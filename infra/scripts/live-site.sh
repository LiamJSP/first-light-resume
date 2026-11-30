# Identify the origin of the canonical site, independently of its stack name.
# Subcommands called from Actions need GetDistribution on the pinned ID only.
canonical_host=liamshermanparris.ca

site_error() { printf 'Site target: %s\n' "$*" >&2; return 1; }

distribution_ids_for_site() {
  aws_site cloudfront list-distributions --query 'DistributionList.Items[].{Id:Id,Aliases:Aliases.Items}' --output json |
    jq -r --arg host "$canonical_host" '.[]? | select(any(.Aliases[]?; ascii_downcase == $host)) | .Id'
}

inspect_live_distribution() {
  local account=$1 id=$2 data origin hostname path
  [[ "$id" =~ ^[A-Z0-9]+$ ]] || { site_error "Expected one exact CloudFront alias for $canonical_host in account $account. Check the AWS profile."; return 1; }
  data=$(aws_site cloudfront get-distribution --id "$id" --query Distribution --output json) || return 1
  jq -e --arg host "$canonical_host" --arg account "$account" --arg id "$id" '
    .Id == $id and (.ARN | split(":")[4]) == $account and .Status == "Deployed"
    and (.DistributionConfig | .Enabled == true and .Staging != true and any(.Aliases.Items[]?; ascii_downcase == $host))
  ' <<< "$data" >/dev/null || { site_error "Distribution $id must be deployed, enabled and own the exact $canonical_host alias in account $account."; return 1; }

  origin=$(jq -ce '.DistributionConfig | .DefaultCacheBehavior.TargetOriginId as $target
    | if any(.CacheBehaviors.Items[]?; .TargetOriginId != $target) then error("cache behaviors use different origins") else . end
    | [.Origins.Items[] | select(.Id == $target)]
    | if length == 1 then .[0] else error("the default behavior does not select a single origin") end' <<< "$data") || return 1
  hostname=$(jq -er '.DomainName | ascii_downcase' <<< "$origin") || return 1
  # Standard S3 REST, dual-stack and website endpoints, including buckets with dots.
  local s3_host='^([a-z0-9][a-z0-9.-]+[a-z0-9])\.s3(\.dualstack)?([.-](website[.-])?[a-z]{2}(-[a-z0-9]+)+-[0-9]+)?\.amazonaws\.com$'
  [[ "$hostname" =~ $s3_host ]] || { site_error "Unsupported origin $hostname on $id. Expected a virtual-hosted S3 bucket endpoint."; return 1; }
  live_bucket=${BASH_REMATCH[1]}
  path=$(jq -r '.OriginPath // ""' <<< "$origin") || return 1
  if [[ -n "$path" ]]; then
    [[ "$path" =~ ^(/[A-Za-z0-9._-]+)+$ && "$path/" != *'/../'* && "$path/" != *'/./'* ]] || { site_error "Cannot bind this S3 origin path unambiguously: $path"; return 1; }
  fi
  live_origin_path=$path
  live_distribution=$id
  live_origin="s3://$live_bucket$live_origin_path"
  aws_site s3api head-bucket --bucket "$live_bucket" --expected-bucket-owner "$account" >/dev/null || return 1
}

# Verify the public hostname reaches CloudFront. CloudFront selects the unique
# exact alias by the request Host, including for flattened DNS at a zone apex.
confirm_live_host() {
  local headers
  headers=$(curl --disable --proto '=https' --silent --show-error --fail --retry 2 --max-time 20 --dump-header - --output /dev/null --write-out '\nhttp_status=%{response_code}\n' "https://$canonical_host/") || return 1
  if ! grep -Fxq 'http_status=200' <<< "$headers" || ! grep -Eiq '^x-amz-cf-id:[[:blank:]]*[^[:space:]]' <<< "$headers"; then
    site_error "Expected an HTTPS 200 response from CloudFront at https://$canonical_host/. Check the current DNS and distribution."
    return 1
  fi
}

# On initial adoption, verify at least one file through both S3 and the public
# hostname. A later interrupted publish may legitimately leave the edge stale.
confirm_initial_content() (
  account=$1
  prefix=${live_origin_path#/}
  if [[ -n "$prefix" ]]; then prefix+=/; fi
  work=$(mktemp -d) || return 1
  trap 'rm -rf -- "$work"' EXIT
  for key in index.html resume.pdf; do
    if [[ "$key" == index.html ]]; then route=/; else route=/resume.pdf; fi
    if ! aws_site s3api get-object --bucket "$live_bucket" --expected-bucket-owner "$account" --key "$prefix$key" "$work/origin" >/dev/null; then continue; fi
    status=$(curl --disable --proto '=https' --silent --show-error --fail --compressed --max-time 25 --output "$work/public" --write-out '%{response_code}' "https://$canonical_host$route") || continue
    if [[ "$status" == 200 && -s "$work/origin" ]] && cmp -s "$work/origin" "$work/public"; then return 0; fi
  done
  site_error "Neither the home page nor the résumé PDF matched the files at $live_origin. Check the origin path and live deployment, then rerun setup."
)

check_saved_origin() {
  local identity=$1 id bucket path
  id=$(stack_output "$identity" DistributionId) || return 1
  bucket=$(stack_output "$identity" SiteBucketName) || return 1
  # CloudFormation persists an empty OriginPath parameter for the bucket root.
  path=$(jq -er 'first(.Parameters[]? | select(.ParameterKey=="OriginPath").ParameterValue | strings) // error("Missing OriginPath")' <<< "$identity") || return 1
  if [[ "$id" != "$live_distribution" || "$bucket" != "$live_bucket" || "$path" != "$live_origin_path" ]]; then
    site_error "The saved target $id / s3://$bucket$path differs from $live_distribution / $live_origin. Check the intended AWS account and origin before rebinding."
    return 1
  fi
}
