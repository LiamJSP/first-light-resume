# Shared AWS CLI settings for the workstation and the GitHub-hosted runner.
AWS_REGION="${AWS_REGION:-us-east-1}"
if [[ "$AWS_REGION" != us-east-1 ]]; then
  printf 'The site and its CloudFront certificate use us-east-1. Received %s.\n' "$AWS_REGION" >&2
  exit 2
fi
export AWS_PAGER=''
if [[ "${GITHUB_ACTIONS:-false}" != true ]]; then
  source "$ROOT/infra/scripts/aws-cli.sh"
  use_workstation_aws_cli
fi
if [[ "${GITHUB_ACTIONS:-false}" == true ]]; then
  unset AWS_PROFILE AWS_DEFAULT_PROFILE
elif [[ -z "${AWS_PROFILE+x}" && -z "${AWS_ACCESS_KEY_ID:-}${AWS_WEB_IDENTITY_TOKEN_FILE:-}" ]]; then
  if [[ -n "${AWS_DEFAULT_PROFILE:-}" ]]; then
    AWS_PROFILE=$AWS_DEFAULT_PROFILE
  elif command -v aws >/dev/null; then
    site_profiles=$(aws configure list-profiles)
    if grep -Fxq first-light <<< "$site_profiles"; then
      AWS_PROFILE=first-light
    elif [[ -n "$site_profiles" && "$site_profiles" != *$'\n'* ]]; then
      AWS_PROFILE=$site_profiles
    elif ! grep -Fxq default <<< "$site_profiles" && grep -Fxq saas-admin <<< "$site_profiles"; then
      AWS_PROFILE=saas-admin
    fi
  fi
fi

aws_site() {
  if [[ -n "${AWS_PROFILE:-}" ]]; then
    command aws --profile "$AWS_PROFILE" --region "$AWS_REGION" "$@"
  else
    env -u AWS_PROFILE -u AWS_DEFAULT_PROFILE aws --region "$AWS_REGION" "$@"
  fi
}

site_login() {
  if [[ "${GITHUB_ACTIONS:-false}" != true && "${SKIP_AWS_LOGIN:-0}" != 1 && -n "${AWS_PROFILE:-}" ]]; then
    if aws_site sts get-caller-identity >/dev/null 2>&1; then return 0; fi
    if aws_site configure get login_session >/dev/null; then aws_site login; else aws_site sso login; fi
  fi
}

# An unknown stack is a valid first install. AccessDenied and network errors are not.
read_stack() {
  local stack_name=$1 result
  if result=$(aws_site cloudformation describe-stacks --stack-name "$stack_name" --output json 2>&1); then
    jq -ce '.Stacks[0] // error("Empty CloudFormation response")' <<< "$result"
  elif [[ "$result" == *'(ValidationError)'* && "$result" == *"Stack with id $stack_name does not exist"* ]]; then
    printf 'null\n'
  else
    printf '%s\n' "$result" >&2
    return 1
  fi
}

stack_output() {
  jq -er --arg key "$2" 'first(.Outputs[]? | select(.OutputKey == $key) | .OutputValue | strings | select(length > 0 and . != "None")) // error("Missing stack output " + $key)' <<< "$1"
}

new_bucket_name() {
  printf '%s-%s-%s\n' "$1" "$2" "$AWS_REGION" | LC_ALL=C tr '[:upper:]' '[:lower:]'
}
