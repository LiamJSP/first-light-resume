latest_release() {
  gh api "repos/$target/actions/runs?branch=main&head_sha=$revision&per_page=100" --jq '[.workflow_runs[] | select(.path==".github/workflows/deploy.yml" and (.event=="push" or .event=="workflow_dispatch"))] | first // {}'
}

check_workflows_enabled() {
  local name workflow attempt
  for name in deploy.yml validate.yml; do
    for attempt in {1..24}; do
      workflow=$(github_object "repos/$target/actions/workflows/$name")
      [[ "$workflow" != null ]] && break
      sleep 5
    done
    [[ "$workflow" != null ]] || fail "GitHub has not registered $name on main yet. Rerun bash setup.sh to resume."
    if [[ $(jq -r .state <<< "$workflow") != active ]]; then gh workflow enable "$name" --repo "$target"; fi
  done
}

did_publish() {
  local result
  result=$(gh api "repos/$target/actions/runs/$1/jobs?per_page=100")
  jq -r 'any(.jobs[]; (.name | startswith("Publish site (")) and .conclusion=="success")' <<< "$result"
}

show_run_failure() {
  local id=$1 jobs check_id
  printf 'Full failure log: gh run view %s --repo %s --log-failed\n' "$id" "$target" >&2
  jobs=$(gh api "repos/$target/actions/runs/$id/jobs?per_page=100") || return 0
  jq -r '.jobs[] | select(.conclusion=="failure") | .name as $job | .steps[]? | select(.conclusion=="failure") | "  Failed: \($job) / \(.name)"' <<< "$jobs" >&2
  while IFS= read -r check_id; do
    [[ "$check_id" =~ ^[0-9]+$ ]] || continue
    # Playwright's GitHub reporter puts assertion details on the job check.
    # Tokens with Actions read access may not also have Checks read access.
    gh api "repos/$target/check-runs/$check_id/annotations?per_page=100" 2>/dev/null |
      jq -r '[.[] | select(.annotation_level=="failure")] | unique_by([.path,.start_line,.message]) | .[:4][]
        | "\(.path):\(.start_line) \(.title // "")\n\(.message // "")"
        | gsub("[\u0000-\u0008\u000b-\u001f\u007f-\u009f]"; "") | split("\n")[:18] | join("\n") | .[:2400]' >&2 || true
  done < <(jq -r '.jobs[] | select(.conclusion=="failure") | .check_run_url // "" | split("/") | last' <<< "$jobs")
}

watch_run() {
  local id=$1 run status last='' url="https://github.com/$target/actions/runs/$1"
  printf 'Following release %s\n' "$url"
  while :; do
    run=$(gh api "repos/$target/actions/runs/$id")
    [[ $(jq -r .head_sha <<< "$run") == "$revision" ]] || fail "main moved. The run at $url belongs to another commit. Rerun setup from the desired main revision."
    status=$(jq -er .status <<< "$run")
    if [[ "$status" != "$last" ]]; then printf '  %s\n' "$status"; last=$status; fi
    if [[ "$status" == completed ]]; then
      if [[ $(jq -r .conclusion <<< "$run") != success ]]; then
        show_run_failure "$id" || true
        fail "Release $(jq -r .conclusion <<< "$run"). Inspect $url and rerun setup after correcting the cause."
      fi
      return 0
    fi
    sleep 15
  done
}

dispatch_release() {
  # This GitHub.com API version returns the ID of the run it just created.
  gh api --method POST -H 'X-GitHub-Api-Version: 2026-03-10' "repos/$target/actions/workflows/deploy.yml/dispatches" -f ref=main --jq .workflow_run_id
}

finish_release() {
  local context run id attempt status conclusion identity stack state published=false
  context=$(gh api "repos/$target/actions/variables/FIRST_LIGHT_RELEASE_CONTEXT" --jq .value)
  check_workflows_enabled
  if [[ "$context" == awaiting-dns ]]; then
    printf 'Source is on GitHub: https://github.com/%s\n' "$target"
    printf 'CI is enabled. After the nameservers take effect, rerun bash setup.sh --new-site to resume this installation.\n'
    exit 3
  fi
  run='{}'
  # A previous successful run on the same SHA might have published to another
  # target. An explicit setup rerun on an unchanged live site gets its own run.
  if [[ "$published_before" != true || "$FIRST_LIGHT_SETUP_MODE" != existing ]]; then run=$(latest_release); fi
  if [[ "$published_before" == false ]]; then
    for attempt in {1..24}; do
      [[ $(jq -r '.id // empty' <<< "$run") != '' ]] && break
      sleep 5
      run=$(latest_release)
    done
  fi
  id=$(jq -r '.id // empty' <<< "$run")
  status=$(jq -r '.status // empty' <<< "$run")
  conclusion=$(jq -r '.conclusion // empty' <<< "$run")
  if [[ -n "$id" && "$status" != completed ]]; then
    watch_run "$id"
    published=$(did_publish "$id")
  elif [[ -n "$id" && "$conclusion" == success ]]; then
    published=$(did_publish "$id")
  elif [[ -n "$id" && "$published_before" == false ]]; then
    watch_run "$id" # Report the initial run's failure and its URL.
  else
    published=false
  fi
  if [[ "$published" == true && "$published_before" == true && "$FIRST_LIGHT_SETUP_MODE" == new ]]; then
    # A success on this commit can predate a reinstall in a different AWS account.
    identity=$(read_stack "${GITHUB_STACK_NAME:-first-light-github-oidc}")
    stack=$(stack_output "$identity" SiteStackName)
    state=$(read_stack "$stack")
    if ! jq -e 'any(.Parameters[]?; .ParameterKey=="PublishDns" and .ParameterValue=="true")' <<< "$state" >/dev/null; then
      published=false
    fi
  fi
  if [[ "$published" != true ]]; then
    id=$(dispatch_release)
    [[ "$id" =~ ^[0-9]+$ ]] || fail 'GitHub accepted the release request without returning a run ID. Rerun bash setup.sh to reconnect.'
    watch_run "$id"
    published=$(did_publish "$id")
    [[ "$published" == true ]] || fail "The workflow finished without publishing. See https://github.com/$target/actions/runs/$id."
  fi
  printf '\nRepository: https://github.com/%s\nVerified release: https://github.com/%s/actions/runs/%s\nSite: https://liamshermanparris.ca\n' "$target" "$target" "$id"
}
