# Workstation-only dependencies. GitHub builds and tests the site on its runner.
supported_aws_cli() {
  local version
  command -v aws >/dev/null || return 1
  version=$(aws --version 2>&1) || return 1
  # 2.32 introduced the console sign-in offered by connect_aws.
  [[ "$version" =~ ^aws-cli/2\.([0-9]+)\. ]] && (( 10#${BASH_REMATCH[1]} >= 32 ))
}

ensure_tools() {
  local data="${XDG_DATA_HOME:-$HOME/.local/share}/first-light" arch url
  local -a packages=()
  if ! supported_aws_cli; then
    export PATH="$data/bin:$PATH"
  fi
  command -v git >/dev/null || packages+=(git-core)
  command -v gh >/dev/null || packages+=(gh)
  command -v jq >/dev/null || packages+=(jq)
  command -v curl >/dev/null || packages+=(curl)
  command -v cmp >/dev/null || packages+=(diffutils)
  if [[ "${FIRST_LIGHT_SETUP_MODE:-existing}" == new ]] && ! command -v dig >/dev/null; then packages+=(bind-utils); fi
  local install_aws=false
  if ! supported_aws_cli; then
    install_aws=true
    command -v unzip >/dev/null || packages+=(unzip)
    command -v gpg >/dev/null || packages+=(gpg2)
  fi
  if (( ${#packages[@]} )); then
    command -v zypper >/dev/null || fail "Install these missing packages and rerun: ${packages[*]}"
    printf 'Installing missing openSUSE packages: %s\n' "${packages[*]}"
    local -a elevate=()
    if (( EUID != 0 )); then elevate=(sudo); fi
    "${elevate[@]}" zypper --non-interactive install --no-recommends "${packages[@]}"
  fi
  if [[ "$install_aws" == true ]]; then
    arch=$(uname -m)
    case "$arch" in x86_64|aarch64) ;; *) fail "Install AWS CLI v2 for $arch and rerun." ;; esac
    url="https://awscli.amazonaws.com/awscli-exe-linux-$arch.zip"
    printf 'Installing the signed AWS CLI v2 in %s\n' "$data"
    local -a download=(curl --proto '=https' --tlsv1.2 --fail --silent --show-error --location --retry 3)
    "${download[@]}" "$url" -o "$setup_tmp/aws.zip"
    "${download[@]}" "$url.sig" -o "$setup_tmp/aws.sig"
    mkdir -m 700 "$setup_tmp/keyring"
    gpg --no-options --batch --homedir "$setup_tmp/keyring" --import "$ROOT/infra/setup/aws-cli-signing-key.asc"
    gpg --no-options --batch --homedir "$setup_tmp/keyring" --verify "$setup_tmp/aws.sig" "$setup_tmp/aws.zip"
    unzip -q "$setup_tmp/aws.zip" -d "$setup_tmp"
    mkdir -p "$data/bin"
    "$setup_tmp/aws/install" --update --install-dir "$data/aws-cli" --bin-dir "$data/bin"
    hash -r
    supported_aws_cli || fail 'AWS CLI installation did not produce the required version (2.32 or later).'
  fi
}

connect_aws() {
  local profiles method
  profiles=$(env -u AWS_PROFILE -u AWS_DEFAULT_PROFILE aws configure list-profiles)
  if [[ ! -v AWS_PROFILE ]]; then
    if [[ -n "${AWS_DEFAULT_PROFILE:-}" ]]; then
      AWS_PROFILE=$AWS_DEFAULT_PROFILE
    elif [[ -n "${AWS_ACCESS_KEY_ID:-}${AWS_WEB_IDENTITY_TOKEN_FILE:-}" ]]; then
      AWS_PROFILE=''
    elif grep -Fxq first-light <<< "$profiles"; then
      AWS_PROFILE=first-light
    elif [[ -z "$profiles" ]]; then
      AWS_PROFILE=first-light
    elif [[ "$profiles" != *$'\n'* ]]; then
      AWS_PROFILE=$profiles
    else
      printf 'Available AWS profiles:\n%s\n' "$profiles" >&2
      read -r -p 'AWS profile for the résumé site: ' AWS_PROFILE || fail 'Set AWS_PROFILE to select your AWS account.'
      grep -Fxq -- "$AWS_PROFILE" <<< "$profiles" || fail 'Choose a listed AWS profile or set AWS_PROFILE explicitly to create a new one.'
    fi
  fi
  export AWS_PROFILE
  source "$ROOT/infra/scripts/aws-site.sh"
  if ! aws_site sts get-caller-identity --output json > "$setup_tmp/identity.json" 2>"$setup_tmp/aws-error"; then
    if [[ -z "$AWS_PROFILE" || "${SKIP_AWS_LOGIN:-0}" == 1 ]]; then
      cat "$setup_tmp/aws-error" >&2
      fail 'The selected AWS credentials could not be used.'
    elif ! grep -Fxq "$AWS_PROFILE" <<< "$profiles"; then
      printf 'Set up AWS profile %s using [1] IAM Identity Center (SSO) or [2] AWS console sign-in.\n' "$AWS_PROFILE"
      read -r -p 'Sign-in method [1]: ' method || fail 'Configure an AWS CLI profile or run setup from an interactive terminal.'
      case "$method" in
        ''|1) aws_site configure sso ;;
        2) aws_site login ;;
        *) fail 'Choose 1 or 2 for AWS sign-in.' ;;
      esac
    elif aws_site configure get sso_session >/dev/null || aws_site configure get sso_start_url >/dev/null; then
      aws_site sso login
    elif aws_site configure get login_session >/dev/null; then
      aws_site login
    else
      cat "$setup_tmp/aws-error" >&2
      fail "Refresh the credentials for AWS profile $AWS_PROFILE and rerun."
    fi
    aws_site sts get-caller-identity --output json > "$setup_tmp/identity.json"
  fi
  printf 'Using AWS account %s in %s.\n' "$(jq -er .Account "$setup_tmp/identity.json")" "$AWS_REGION"
  export SKIP_AWS_LOGIN=1
}
