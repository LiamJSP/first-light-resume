# Used only for an installation explicitly provisioned with --new-site.
deploy_stack() {
  aws_site cloudformation deploy --stack-name "$stack" --template-file infra/cloudformation/site.yaml --role-arn "$execution_role" --no-fail-on-empty-changeset --parameter-overrides "${parameters[@]}" "PublishDns=$1"
}

prepare_managed_origin() {
  local expected_bucket state bucket
  stack=$(stack_output "$identity" SiteStackName)
  expected_bucket=$(stack_output "$identity" SiteBucketName)
  execution_role=$(stack_output "$identity" ExecutionRoleArn)

  aws_site cloudformation validate-template --template-body file://infra/cloudformation/site.yaml >/dev/null
  state=$(read_stack "$stack")
  parameters=()
  if [[ "$state" == null ]]; then
    publish_dns=false
    parameters+=("SiteBucketName=$expected_bucket")
    PRIMARY_HOSTED_ZONE_ID=$(jq -er '.Parameters[] | select(.ParameterKey=="PrimaryHostedZoneId").ParameterValue' <<< "$identity")
    SECONDARY_HOSTED_ZONE_ID=$(jq -er '.Parameters[] | select(.ParameterKey=="SecondaryHostedZoneId").ParameterValue' <<< "$identity")
  else
    # Preserve the first-upload gate if the preceding run stopped partway.
    publish_dns=$(jq -er '.Parameters[] | select(.ParameterKey=="PublishDns").ParameterValue | select(. == "true" or . == "false")' <<< "$state")
    if [[ "$(stack_output "$state" SiteBucketName)" != "$expected_bucket" ]]; then
      echo 'The installed origin has changed. Rerun the GitHub bootstrap for this site.' >&2
      exit 1
    fi
  fi
  # Omitted options keep installed values on updates and use template defaults on create.
  if [[ -n "${PRIMARY_DOMAIN:-}" ]]; then parameters+=("PrimaryDomain=$PRIMARY_DOMAIN"); fi
  if [[ -n "${SECONDARY_DOMAIN:-}" ]]; then parameters+=("SecondaryDomain=$SECONDARY_DOMAIN"); fi
  if [[ -n "${PRIMARY_HOSTED_ZONE_ID:-}" ]]; then parameters+=("PrimaryHostedZoneId=$PRIMARY_HOSTED_ZONE_ID"); fi
  if [[ -n "${SECONDARY_HOSTED_ZONE_ID:-}" ]]; then parameters+=("SecondaryHostedZoneId=$SECONDARY_HOSTED_ZONE_ID"); fi

  deploy_stack "$publish_dns"
  state=$(read_stack "$stack")
  bucket=$(stack_output "$state" SiteBucketName)
  distribution=$(stack_output "$state" DistributionId)
  site_url=$(stack_output "$state" PrimaryUrl)
  origin="s3://$bucket"
}
