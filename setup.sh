#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$ROOT"

fail() { printf 'Setup stopped: %s\n' "$*" >&2; exit 1; }

requested_repo=''
visibility=private
export FIRST_LIGHT_SETUP_MODE=existing
inspect_only=false
while (( $# )); do
  case "$1" in
    --repo) (( $# >= 2 )) || fail '--repo requires NAME or OWNER/NAME.'; requested_repo=$2; shift 2 ;;
    --public) visibility=public; shift ;;
    --new-site) FIRST_LIGHT_SETUP_MODE=new; shift ;;
    --inspect) inspect_only=true; shift ;;
    --help|-h) printf '%s\n' 'Usage: bash setup.sh [--repo NAME|OWNER/NAME] [--public] [--inspect | --new-site]' 'The default binds the current live site. --inspect prints its AWS target. --new-site opts into provisioning fresh hosting.'; exit 0 ;;
    *) fail "Unknown option $1. Use --help." ;;
  esac
done
setup_tmp=$(mktemp -d)
trap 'rm -rf -- "$setup_tmp"' EXIT
export GH_HOST=github.com
source infra/setup/workstation.sh
source infra/setup/repository.sh
source infra/setup/release.sh
source infra/scripts/live-site.sh
source infra/setup/target.sh

if [[ "$inspect_only" == true && "$FIRST_LIGHT_SETUP_MODE" == new ]]; then fail 'Use --inspect for the live site or --new-site for a new installation.'; fi
ensure_tools
connect_aws
select_setup_target "$(jq -er .Account "$setup_tmp/identity.json")"
if [[ "$inspect_only" == true ]]; then exit 0; fi
export GITHUB_STACK_NAME="$bootstrap_stack"
if [[ "$FIRST_LIGHT_SETUP_MODE" == existing ]]; then
  export FIRST_LIGHT_VERIFIED_DISTRIBUTION="$live_distribution" FIRST_LIGHT_VERIFIED_ORIGIN="$live_origin"
fi
github_user=$(gh api user) || fail 'Sign into the intended GitHub.com account with gh auth login and rerun.'
login=$(jq -er .login <<< "$github_user")
printf 'Signed in to GitHub as %s.\n' "$login"
# OAuth tokens need the workflow scope to push files in .github/workflows.
# Fine-grained tokens report their access through repository permissions instead.
scope_line=$(gh api --include user | awk 'tolower($0) ~ /^x-oauth-scopes:/{sub(/^[^:]*:/,"");gsub(/[[:space:]]/,"");print "scopes:" $0}')
scopes=",${scope_line#scopes:},"
if [[ "$scopes" != ",," && ( "$scopes" != *,workflow,* || "$scopes" != *,repo,* ) ]]; then
  if [[ -n "${GH_TOKEN:-}${GITHUB_TOKEN:-}" ]]; then
    fail 'The supplied token needs repo and workflow scopes, or use a fine-grained token with equivalent repository permissions.'
  fi
  gh auth refresh --hostname github.com --scopes repo,workflow
  [[ $(gh api user --jq .login) == "$login" ]] || fail 'The active GitHub account changed during authorization.'
fi

prepare_repository
enable_actions
bash infra/scripts/bootstrap-github.sh "${target%/*}" "${target#*/}" production
git_network push --set-upstream origin main:refs/heads/main
if [[ $(gh api "repos/$target" --jq .default_branch) != main ]]; then
  gh repo edit "$target" --default-branch main
fi
finish_release
