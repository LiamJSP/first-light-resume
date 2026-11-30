#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$ROOT/infra/scripts/aws-site.sh"
source "$ROOT/infra/scripts/live-site.sh"
source "$ROOT/infra/setup/target.sh"
source "$ROOT/infra/setup/dns.sh"
if (( $# == 0 )); then
  target=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
else
  target="$1/${2:?Usage: bootstrap-github.sh OWNER REPOSITORY [production]}"
fi
[[ "${3:-production}" == production ]] || { echo 'The site uses the production environment.' >&2; exit 2; }

repo=$(gh api "repos/$target")
owner=$(jq -er '.owner.login' <<< "$repo")
repository=$(jq -er '.name' <<< "$repo")
owner_id=$(jq -er '.owner.id' <<< "$repo")
repo_id=$(jq -er '.id' <<< "$repo")
site_login
account=$(aws_site sts get-caller-identity --query Account --output text)
select_setup_target "$account"
if [[ "${FIRST_LIGHT_SETUP_MODE:-existing}" == existing && -n "${FIRST_LIGHT_VERIFIED_DISTRIBUTION:-}" ]]; then
  if [[ "$live_distribution" != "$FIRST_LIGHT_VERIFIED_DISTRIBUTION" || "$live_origin" != "$FIRST_LIGHT_VERIFIED_ORIGIN" ]]; then
    site_error 'The live target changed during setup. Rerun to inspect the new target.'
  fi
fi
old_repo=$(jq -r '.GitHubRepositoryId // empty' <<< "$previous")
if [[ -n "$old_repo" && "$old_repo" != "$repo_id" ]]; then
  printf 'AWS stack %s currently trusts repository ID %s. Releases from that repository will lose access.\n' "$bootstrap_stack" "$old_repo" >&2
  read -r -p "Move deployment access to $target? [y/N] " move || exit 1
  [[ "$move" == [Yy] ]] || exit 1
fi

context=environment
endpoint="repos/$target/environments/production"
detail=''
if ! detail=$(gh api "$endpoint" --silent 2>&1); then
  if [[ "$detail" == *'HTTP 404'* ]]; then
    if detail=$(gh api --method PUT "$endpoint" --silent 2>&1); then detail=''; fi
  fi
  if [[ -n "$detail" ]]; then
    earlier=$(jq -r '[.Parameters[]? | {key:.ParameterKey,value:.ParameterValue}] | from_entries | .ReleaseContext // (if .GitHubSubject then "environment" else "new" end)' <<< "$repository_identity")
    # A plan restriction on a private repository is distinct from a missing
    # permission. Keep an installed production environment's protection rules.
    if [[ $(jq -r .private <<< "$repo") == true && "$detail" == *'HTTP 403'* && "${detail,,}" == *'upgrade'* ]]; then
      if [[ "$earlier" == environment ]]; then
        printf 'The current GitHub plan cannot enforce the previous production environment. AWS can restrict releases to this repository and main.\n' >&2
        read -r -p 'Switch this installation to main-branch OIDC? [y/N] ' switch_context || exit 1
        [[ "$switch_context" == [Yy] ]] || exit 1
      fi
      context=branch
      echo 'Using main-branch OIDC for this private repository.'
    else
      printf 'Production environment setup failed: %s\n' "$detail" >&2
      exit 1
    fi
  fi
fi
subject_context='environment:production'
variable_scope=(--env production)
if [[ "$context" == branch ]]; then
  subject_context='ref:refs/heads/main'
  variable_scope=()
fi
legacy_subject="repo:$owner/$repository:$subject_context"
immutable_subject="repo:$owner@$owner_id/$repository@$repo_id:$subject_context"
subjects=${GITHUB_SUBJECT:-$legacy_subject,$immutable_subject}

dns_pending=false
if [[ "${FIRST_LIGHT_SETUP_MODE:-existing}" == existing ]]; then
  template=live-publisher.yaml
  hosting_parameters=("SiteBucketName=$live_bucket" "DistributionId=$live_distribution" "OriginPath=$live_origin_path")
  destination="$live_origin via CloudFront $live_distribution"
else
  template=github-oidc.yaml
  if [[ "$state" == null ]]; then
    bucket=${SITE_BUCKET_NAME:-$(jq -r '.SiteBucketName // empty' <<< "$previous")}
    if [[ -z "$bucket" ]]; then bucket=$(new_bucket_name "$site_stack" "$account"); fi
    preferred_primary=${PRIMARY_HOSTED_ZONE_ID:-$(jq -r '.PrimaryHostedZoneId // empty' <<< "$previous")}
    preferred_secondary=${SECONDARY_HOSTED_ZONE_ID:-$(jq -r '.SecondaryHostedZoneId // empty' <<< "$previous")}
    resolve_public_zone liamshermanparris.ca "$preferred_primary" Z00547713V1Q08560PP6M "$account"
    primary_zone=$resolved_zone
    resolve_public_zone liamshermanparris.com "$preferred_secondary" Z02417622JRJF2EWPP15F "$account"
    secondary_zone=$resolved_zone
  else
    bucket=$(stack_output "$state" SiteBucketName)
    primary_zone=$(jq -er '.Parameters[] | select(.ParameterKey=="PrimaryHostedZoneId").ParameterValue' <<< "$state")
    secondary_zone=$(jq -er '.Parameters[] | select(.ParameterKey=="SecondaryHostedZoneId").ParameterValue' <<< "$state")
  fi
  hosting_parameters=("SiteStackName=$site_stack" "SiteBucketName=$bucket" "PrimaryHostedZoneId=$primary_zone" "SecondaryHostedZoneId=$secondary_zone")
  destination=$site_stack
fi

# Keep stack-owned providers stack-owned on reruns.
if [[ "$identity" == null ]]; then
  provider=$(aws_site iam list-open-id-connect-providers --query "OpenIDConnectProviderList[?ends_with(Arn, '/token.actions.githubusercontent.com')].Arn | [0]" --output text)
  if [[ "$provider" == None ]]; then provider=''; fi
else
  provider=$(jq -r '.GitHubOidcProviderArn // ""' <<< "$previous")
fi

aws_site cloudformation deploy --stack-name "$bootstrap_stack" --template-file "$ROOT/infra/cloudformation/$template" --capabilities CAPABILITY_NAMED_IAM --no-fail-on-empty-changeset --parameter-overrides "ReleaseContext=$context" "GitHubSubject=$subjects" "GitHubRepositoryId=$repo_id" "GitHubOwnerId=$owner_id" "GitHubOidcProviderArn=$provider" "${hosting_parameters[@]}"

identity=$(read_stack "$bootstrap_stack")
role=$(stack_output "$identity" RoleArn)
gh variable set AWS_DEPLOY_ROLE_ARN "${variable_scope[@]}" --repo "$target" --body "$role"
gh variable set AWS_BOOTSTRAP_STACK "${variable_scope[@]}" --repo "$target" --body "$bootstrap_stack"
if [[ "$dns_pending" == true ]]; then context=awaiting-dns; fi
# This flag is read while GitHub is scheduling jobs, before environment variables are available.
gh variable set FIRST_LIGHT_RELEASE_CONTEXT --repo "$target" --body "$context"
printf 'Configured %s for %s in AWS account %s (%s).\n' "$target" "$destination" "$account" "$context"
