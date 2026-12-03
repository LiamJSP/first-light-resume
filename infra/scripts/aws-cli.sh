# Sourced by workstation setup and local publishing scripts.
supported_aws_cli() {
  local version
  version=$("${1:-aws}" --version 2>&1) || return 1
  [[ "$version" =~ ^aws-cli/2\.([0-9]+)\.[0-9]+([[:space:]]|$) ]] || return 1
  (( 10#${BASH_REMATCH[1]} >= 32 ))
}

use_workstation_aws_cli() {
  local bin="${XDG_DATA_HOME:-$HOME/.local/share}/first-light/bin"
  if ! supported_aws_cli && [[ -x "$bin/aws" ]] && supported_aws_cli "$bin/aws"; then
    export PATH="$bin:$PATH"
  fi
}
