#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$ROOT/infra/scripts/aws-site.sh"
for command_name in aws node npm jq curl cmp; do
  command -v "$command_name" >/dev/null 2>&1 || { printf 'Missing: %s\n' "$command_name" >&2; exit 4; }
done

printf 'Node: %s\n' "$(node --version)"
printf 'npm: %s\n' "$(npm --version)"
printf 'AWS CLI: %s\n' "$(aws --version 2>&1)"
aws_site sts get-caller-identity --query '{Account:Account,Arn:Arn}' --output table
if [[ "${FIRST_LIGHT_SETUP_MODE:-existing}" == existing ]]; then
  source "$ROOT/infra/scripts/live-site.sh"
  source "$ROOT/infra/setup/target.sh"
  account=$(aws_site sts get-caller-identity --query Account --output text)
  select_setup_target "$account"
  exit 0
fi
primary=${PRIMARY_HOSTED_ZONE_ID:-}
secondary=${SECONDARY_HOSTED_ZONE_ID:-}
if [[ -z "$primary" || -z "$secondary" ]]; then
  installation=$(read_stack "${GITHUB_STACK_NAME:-first-light-github-oidc}")
  primary=${primary:-$(jq -r '.Parameters[]? | select(.ParameterKey=="PrimaryHostedZoneId").ParameterValue' <<< "$installation")}
  secondary=${secondary:-$(jq -r '.Parameters[]? | select(.ParameterKey=="SecondaryHostedZoneId").ParameterValue' <<< "$installation")}
fi
for zone in "$primary" "$secondary"; do
  if [[ -z "$zone" ]]; then
    printf 'No hosted zone recorded. Supply both zone IDs or complete managed setup.\n' >&2
    exit 1
  fi
  aws_site route53 get-hosted-zone --id "$zone" --query '{Name:HostedZone.Name,Private:HostedZone.Config.PrivateZone}' --output table
done
