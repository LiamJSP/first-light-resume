github_object() {
  local result
  if result=$(gh api "$1" 2>"$setup_tmp/github-error"); then
    printf '%s\n' "$result"
  elif grep -q 'HTTP 404' "$setup_tmp/github-error"; then
    printf 'null\n'
  else
    cat "$setup_tmp/github-error" >&2
    return 1
  fi
}

github_remote_name() {
  local value=$1
  case "$value" in
    https://github.com/*) value=${value#https://github.com/} ;;
    git@github.com:*) value=${value#git@github.com:} ;;
    ssh://git@github.com/*) value=${value#ssh://git@github.com/} ;;
    *) fail 'Origin must identify the intended GitHub.com repository.' ;;
  esac
  value=${value%/}
  value=${value%.git}
  [[ "$value" =~ ^[[:alnum:]_.-]+/[[:alnum:]_.-]+$ ]] || fail 'Origin has an unexpected repository path.'
  printf '%s\n' "$value"
}

same_github_name() (
  shopt -s nocasematch
  [[ "$1" == "$2" ]]
)

prepare_repository() {
  local remote_name='' origin_url='' push_url fetch_from inferred id existing repo_json author email branches base remote_commit='' branch changes
  local -a paths=(.github .gitignore .nvmrc astro.config.mjs svelte.config.js svgo.config.mjs tsconfig.json package.json package-lock.json playwright.config.ts lighthouserc.json CONTENT.md DEPLOYMENT.md README.md SEO-AUDIT.md VERIFICATION.md setup.sh src public infra scripts tests)
  # An unpacked folder can live inside another checkout. Give the site its own root.
  if [[ ! -e .git ]]; then git init --initial-branch=main .; fi
  [[ "$(git rev-parse --show-toplevel)" -ef "$ROOT" ]] || fail 'Run setup in the résumé project root.'
  if git remote | grep -Fxq origin; then
    origin_url=$(git remote get-url origin)
    push_url=$(git remote get-url --push --all origin)
    remote_name=$(github_remote_name "$origin_url")
    local push_name
    push_name=$(github_remote_name "$push_url")
    same_github_name "$push_name" "$remote_name" || fail 'Origin fetch and push destinations differ. Select one résumé repository before setup.'
  fi
  if [[ -z "$requested_repo" && -z "$remote_name" ]]; then
    # Reuse an installed site's repository even when starting from another fresh ZIP.
    existing=$repository_identity
    id=$(jq -r '.Parameters[]? | select(.ParameterKey=="GitHubRepositoryId").ParameterValue' <<< "$existing")
    if [[ -n "$id" ]]; then
      inferred=$(github_object "repositories/$id")
      remote_name=$(jq -r '.full_name // empty' <<< "$inferred")
      [[ -n "$remote_name" ]] || fail 'The active GitHub account cannot see the repository bound to this site. Check gh auth status and repository access, or use --repo to select an intentional replacement.'
    fi
  fi
  target=${requested_repo:-${remote_name:-$login/first-light-resume}}
  if [[ "$target" != */* ]]; then target="$login/$target"; fi
  [[ "$target" =~ ^[[:alnum:]][[:alnum:]_.-]*/[[:alnum:]_.-]+$ ]] || fail 'Use a repository name or OWNER/NAME.'
  if [[ -n "$origin_url" ]] && ! same_github_name "$target" "$remote_name"; then fail 'The requested repository differs from this checkout’s origin.'; fi

  repo_json=$(github_object "repos/$target")
  if [[ "$repo_json" == null ]]; then
    printf 'Creating %s repository %s.\n' "$visibility" "$target"
    gh repo create "$target" "--$visibility" --description 'Liam Sherman Parris’s résumé and portfolio'
    repo_json=$(gh api "repos/$target")
  fi
  target=$(jq -er .full_name <<< "$repo_json")
  jq -e '.permissions.admin and (.archived | not)' <<< "$repo_json" >/dev/null || fail "An active repository with administrative access is required for setup: $target"
  printf 'Using GitHub repository %s (%s).\n' "$target" "$(jq -r .visibility <<< "$repo_json")"
  fetch_from=origin
  if [[ -z "$origin_url" ]]; then fetch_from="https://github.com/$target.git"; fi
  branches=$(git_network ls-remote --heads "$fetch_from")
  base=main
  if [[ -n "$branches" ]]; then
    if ! awk '$2=="refs/heads/main" {found=1} END {exit !found}' <<< "$branches"; then base=$(jq -er .default_branch <<< "$repo_json"); fi
    git_network fetch --no-tags "$fetch_from" "refs/heads/$base"
    remote_commit=$(git rev-parse FETCH_HEAD)
    # Stop before changing CI settings on an unrelated nonempty repository.
    if ! git show "$remote_commit:package.json" 2>/dev/null | jq -e '.name=="first-light-portfolio"' >/dev/null; then
      if git ls-tree -r --name-only "$remote_commit" | grep -Ev '^(README(\.md)?|LICENSE(\.md)?|\.gitignore|\.gitattributes)$' >/dev/null; then
        fail "$target already contains a different project. Choose another name with --repo."
      fi
    fi
  fi
  branch=$(git symbolic-ref --quiet --short HEAD) || fail 'Check out main before running setup from a detached checkout.'
  if [[ "$branch" != main ]]; then
    if git rev-parse --verify HEAD >/dev/null 2>&1 && [[ -n "$branches" ]]; then
      fail "This checkout is on $branch. Switch to main before publishing."
    fi
    if git rev-parse --verify HEAD >/dev/null 2>&1; then git branch -m main; else git symbolic-ref HEAD refs/heads/main; fi
  fi
  if [[ -n "$branches" ]]; then
    if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
      git diff --cached --quiet || fail 'The existing Git index contains staged work. Commit it before importing remote history.'
      # Compare against the remote without touching the worktree or the real index.
      GIT_INDEX_FILE="$setup_tmp/import-index" git read-tree "$remote_commit"
      GIT_INDEX_FILE="$setup_tmp/import-index" git add --ignore-removal -- "${paths[@]}"
      if [[ -f .gitattributes ]]; then
        GIT_INDEX_FILE="$setup_tmp/import-index" git add -- .gitattributes
      fi
      changes=$(GIT_INDEX_FILE="$setup_tmp/import-index" git diff --cached --name-only --diff-filter=MT "$remote_commit")
      if [[ -n "$changes" ]]; then
        printf 'The local ZIP would replace these files in %s:\n%s\n' "$target" "$changes" >&2
        local answer
        read -r -p 'Import these local versions into the existing history? [y/N] ' answer || return 1
        [[ "$answer" == [Yy] ]] || fail 'Import stopped with the remote files intact.'
      fi
      git reset --mixed "$remote_commit"
      git ls-files --deleted -z | git checkout-index -z --stdin
    elif git merge-base --is-ancestor HEAD "$remote_commit"; then
      git merge --ff-only "$remote_commit"
    elif ! git merge-base --is-ancestor "$remote_commit" HEAD; then
      fail "Local and remote histories differ. Integrate origin/$base and rerun."
    fi
  fi
  if [[ -z "$origin_url" ]]; then
    origin_url="https://github.com/$target.git"
    git remote add origin "$origin_url"
  fi
  if [[ "$origin_url" == https://github.com/* ]]; then
    git config --local --replace-all credential.https://github.com.helper ''
    git config --local --add credential.https://github.com.helper '!gh auth git-credential'
  fi
  author=$(git config --get user.name || true)
  email=$(git config --get user.email || true)
  if [[ -z "$author" ]]; then git config --local user.name "$(jq -r '.name // .login' <<< "$github_user")"; fi
  if [[ -z "$email" ]]; then git config --local user.email "$(jq -r .id <<< "$github_user")+$login@users.noreply.github.com"; fi
  # Git rejects an optional path that is absent from both the worktree and index.
  if [[ -f .gitattributes ]] || git ls-files --error-unmatch -- .gitattributes >/dev/null 2>&1; then
    paths+=(.gitattributes)
  fi
  git add -- "${paths[@]}"
  if ! git diff --cached --quiet -- "${paths[@]}"; then
    # Path-limited commit keeps unrelated staged files out of the release.
    git commit --only -m 'Set up First Light résumé site and AWS delivery' -- "${paths[@]}"
  fi
  revision=$(git rev-parse HEAD)
  published_before=false
  if [[ -n "$branches" && "$base" == main && "$revision" == "$remote_commit" ]]; then published_before=true; fi
}

git_network() {
  # The active gh login also works when an existing origin is written as SSH.
  git -c credential.https://github.com.helper= -c 'credential.https://github.com.helper=!gh auth git-credential' -c 'url.https://github.com/.insteadOf=git@github.com:' -c 'url.https://github.com/.insteadOf=ssh://git@github.com/' "$@"
}

enable_actions() {
  local endpoint="repos/$target/actions/permissions" settings
  settings=$(gh api "$endpoint")
  if [[ $(jq -r .enabled <<< "$settings") != true ]]; then
    jq '{enabled:true} + with_entries(select(.key=="allowed_actions" or .key=="sha_pinning_required"))' <<< "$settings" | gh api --method PUT "$endpoint" --input - --silent
  fi
}
