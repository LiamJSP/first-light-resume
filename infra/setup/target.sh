# Read-only discovery shared by the one-command entry point and the direct
# GitHub bootstrap. Call it before changing a repository, IAM, or hosting.
select_setup_target() {
  local account=$1 ids saved_mode expected_stack address4 address6 old
  case "${FIRST_LIGHT_SETUP_MODE:-existing}" in
    existing) bootstrap_stack=${GITHUB_STACK_NAME:-first-light-live-publisher} ;;
    new) bootstrap_stack=${GITHUB_STACK_NAME:-first-light-github-oidc} ;;
    *) site_error 'Setup mode must be existing or new.'; return 1 ;;
  esac
  identity=$(read_stack "$bootstrap_stack") || return 1
  previous=$(jq -c '[.Parameters[]? | {key:.ParameterKey, value:.ParameterValue}] | from_entries' <<< "$identity") || return 1
  saved_mode=$(jq -r 'first(.Outputs[]? | select(.OutputKey=="DeploymentMode").OutputValue)
    // (if any(.Outputs[]?; .OutputKey=="ExecutionRoleArn") then "managed" else "" end)' <<< "$identity") || return 1
  ids=$(distribution_ids_for_site) || return 1
  repository_identity=$identity
  if [[ "${FIRST_LIGHT_SETUP_MODE:-existing}" == existing ]]; then
    if [[ "$identity" != null && "$saved_mode" != existing ]]; then
      site_error "Stack $bootstrap_stack serves another purpose. Use the default first-light-live-publisher or a separate GITHUB_STACK_NAME."
      return 1
    fi
    inspect_live_distribution "$account" "$ids" || return 1
    confirm_live_host || return 1
    if [[ "$identity" == null ]]; then
      confirm_initial_content "$account" || return 1
    else
      check_saved_origin "$identity" || return 1
    fi
    if [[ -n "${SITE_BUCKET_NAME:-}" && "$SITE_BUCKET_NAME" != "$live_bucket" ]]; then
      site_error "SITE_BUCKET_NAME differs from the live S3 origin $live_bucket."; return 1
    fi
    if [[ -n "${STACK_NAME:-}" ]]; then
      expected_stack=$(read_stack "$STACK_NAME") || return 1
      if ! jq -e --arg id "$ids" --arg bucket "$live_bucket" '
        any(.Outputs[]?; .OutputKey=="DistributionId" and .OutputValue==$id) and
        any(.Outputs[]?; .OutputKey=="SiteBucketName" and .OutputValue==$bucket)' <<< "$expected_stack" >/dev/null; then
        site_error "The outputs of STACK_NAME=$STACK_NAME do not match the live site."; return 1
      fi
    fi
    if [[ "$identity" == null && "$bootstrap_stack" != first-light-github-oidc ]]; then
      old=$(read_stack first-light-github-oidc) || return 1
      if jq -e --arg bucket "$live_bucket" 'any(.Outputs[]?; .OutputKey=="SiteBucketName" and .OutputValue==$bucket)' <<< "$old" >/dev/null; then
        repository_identity=$old
      fi
    fi
    printf 'Existing site verified: https://%s/ | AWS %s | CloudFront %s | %s\n' "$canonical_host" "$account" "$ids" "$live_origin"
    return 0
  fi

  if [[ "$identity" != null && "$saved_mode" != managed ]]; then
    site_error "Stack $bootstrap_stack is not the infrastructure bootstrap for a new site."; return 1
  fi
  site_stack=${STACK_NAME:-$(jq -r '.SiteStackName // "first-light-site"' <<< "$previous")}
  if [[ "$identity" != null && "$(jq -r .SiteStackName <<< "$previous")" != "$site_stack" ]]; then
    site_error "The saved infrastructure stack does not match $site_stack."; return 1
  fi
  state=$(read_stack "$site_stack") || return 1
  if [[ "$state" == null ]]; then
    [[ -z "$ids" ]] || { site_error 'The domain already has a CloudFront distribution. Run bash setup.sh to bind the live site.'; return 1; }
    address4=$(dig +short +time=5 +tries=2 A "$canonical_host.") || return 1
    address6=$(dig +short +time=5 +tries=2 AAAA "$canonical_host.") || return 1
    if [[ -n "$address4$address6" ]]; then
      site_error "$canonical_host already has public routing. Select the account that owns the live site and run bash setup.sh."; return 1
    fi
  else
    if [[ "$identity" == null ]]; then
      site_error "$site_stack already exists. Run bash setup.sh for the previously launched site."; return 1
    fi
    case "$(jq -r .StackStatus <<< "$state")" in
      CREATE_IN_PROGRESS|REVIEW_IN_PROGRESS) aws_site cloudformation wait stack-create-complete --stack-name "$site_stack" || return 1 ;;
      UPDATE_IN_PROGRESS|UPDATE_COMPLETE_CLEANUP_IN_PROGRESS) aws_site cloudformation wait stack-update-complete --stack-name "$site_stack" || return 1 ;;
      CREATE_COMPLETE|UPDATE_COMPLETE|UPDATE_ROLLBACK_COMPLETE) ;;
      *) site_error "Check CloudFormation events for $site_stack before resuming."; return 1 ;;
    esac
    state=$(read_stack "$site_stack") || return 1
    ids=$(distribution_ids_for_site) || return 1
    if ! jq -e --arg id "$ids" --arg bucket "$(jq -r .SiteBucketName <<< "$previous")" '
      any(.Outputs[]?; .OutputKey=="DistributionId" and .OutputValue==$id) and
      any(.Outputs[]?; .OutputKey=="SiteBucketName" and .OutputValue==$bucket)' <<< "$state" >/dev/null; then
      site_error "The existing site does not match the saved managed installation."; return 1
    fi
  fi
}
