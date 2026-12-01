# Workstation-only dependencies. GitHub builds and tests the site on its runner.
source "$ROOT/infra/scripts/aws-cli.sh"

as_root() {
  if (( EUID == 0 )); then "$@"; else sudo "$@"; fi
}

install_linux_aws() {
  local data=$1 arch url
  arch=$(uname -m)
  case "$arch" in x86_64|aarch64) ;; *) fail "Install AWS CLI v2.32 or later for $arch and rerun." ;; esac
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
  export PATH="$data/bin:$PATH"
}

ensure_tools() {
  local data="${XDG_DATA_HOME:-$HOME/.local/share}/first-light" system manager=manual
  local git_pkg=git gh_pkg=gh dig_pkg=bind gpg_pkg=gnupg
  local -a packages=()
  system=$(uname -s)
  case "$system" in
    Darwin) manager=brew ;;
    Linux)
      if command -v zypper >/dev/null; then
        manager=zypper; git_pkg=git-core; dig_pkg=bind-utils; gpg_pkg=gpg2
      elif command -v apt-get >/dev/null; then
        manager=apt; dig_pkg=bind9-dnsutils
      elif command -v pacman >/dev/null; then
        manager=pacman; gh_pkg=github-cli
      fi ;;
    *) fail 'Run publisher setup from macOS or Linux. On Windows, use an Ubuntu shell in WSL 2.' ;;
  esac

  use_workstation_aws_cli
  if [[ "$inspect_only" != true ]]; then
    command -v git >/dev/null || packages+=("$git_pkg")
    command -v gh >/dev/null || packages+=("$gh_pkg")
  fi
  command -v jq >/dev/null || packages+=(jq)
  command -v curl >/dev/null || packages+=(curl)
  command -v cmp >/dev/null || packages+=(diffutils)
  if [[ "${FIRST_LIGHT_SETUP_MODE:-existing}" == new ]] && ! command -v dig >/dev/null; then packages+=("$dig_pkg"); fi
  if ! supported_aws_cli; then
    if [[ "$system" == Darwin ]]; then
      packages+=(awscli)
    else
      command -v unzip >/dev/null || packages+=(unzip)
      command -v gpg >/dev/null || packages+=("$gpg_pkg")
    fi
  fi

  if [[ -n "${packages[0]:-}" ]]; then
    printf 'Installing workstation packages: %s\n' "${packages[*]}"
    case "$manager" in
      brew)
        command -v brew >/dev/null || fail "Install Homebrew or install these dependencies yourself: ${packages[*]}"
        brew install "${packages[@]}"
        export PATH="$(brew --prefix)/bin:$PATH" ;;
      zypper) as_root zypper --non-interactive install --no-recommends "${packages[@]}" ;;
      apt) as_root apt-get update && as_root apt-get install -y --no-install-recommends "${packages[@]}" ;;
      pacman) as_root pacman -S --needed "${packages[@]}" ;;
      *) fail "Install these missing tools and rerun: ${packages[*]}" ;;
    esac
  fi
  if [[ "$system" == Linux ]] && ! supported_aws_cli; then install_linux_aws "$data"; fi
  supported_aws_cli || fail 'The active aws command must be AWS CLI v2.32 or later. Check aws --version and PATH, then rerun.'
  if [[ "$inspect_only" != true ]] && ! gh variable set --help >/dev/null 2>&1; then
    fail 'Update GitHub CLI to a version with gh variable set. See the publishing guide in DEPLOYMENT.md.'
  fi
}

connect_aws() {
  local profiles method
  profiles=$(env -u AWS_PROFILE -u AWS_DEFAULT_PROFILE aws configure list-profiles)
  if [[ -z "${AWS_PROFILE+x}" ]]; then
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
