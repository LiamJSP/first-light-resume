#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
source infra/scripts/aws-site.sh

case "${1:-}" in
  --artifact) ;; # CI supplies the dist directory that passed validation.
  '') [[ -d node_modules ]] || npm ci
      REQUIRE_FINAL_CONTENT="${REQUIRE_FINAL_CONTENT:-1}" npm run preflight
      npm run check
      npm run build ;;
  *) echo 'Usage: deploy.sh [--artifact]' >&2; exit 2 ;;
esac
for file in index.html resume/index.html resume.pdf 404.html search.json sitemap-0.xml; do
  [[ -s "dist/$file" ]] || { printf 'Incomplete release: missing dist/%s\n' "$file" >&2; exit 2; }
done
for directory in _astro assets; do
  [[ -d "dist/$directory" ]] || { printf 'Incomplete release: missing dist/%s/\n' "$directory" >&2; exit 2; }
done

site_login
account=$(aws_site sts get-caller-identity --query Account --output text)
identity=null
mode=existing
if [[ "${GITHUB_ACTIONS:-false}" == true || -n "${GITHUB_STACK_NAME:-}" ]]; then
  [[ -n "${GITHUB_STACK_NAME:-}" ]] || { echo 'Set up the production AWS binding with bash setup.sh before publishing.' >&2; exit 1; }
  identity=$(read_stack "$GITHUB_STACK_NAME")
  mode=$(stack_output "$identity" DeploymentMode) || { echo 'The release binding is missing or predates live-site detection. Run bash setup.sh.' >&2; exit 1; }
else
  identity=$(read_stack first-light-live-publisher)
fi

case "$mode" in
  existing)
    source infra/scripts/live-site.sh
    if [[ "$identity" == null ]]; then
      distribution=$(distribution_ids_for_site)
    else
      distribution=$(stack_output "$identity" DistributionId)
    fi
    inspect_live_distribution "$account" "$distribution"
    if [[ "$identity" != null ]]; then check_saved_origin "$identity"; else confirm_initial_content "$account"; fi
    confirm_live_host
    origin=$live_origin
    site_url="https://$canonical_host"
    ;;
  managed)
    source infra/scripts/managed-site.sh
    prepare_managed_origin
    ;;
  *) printf 'Unrecognized deployment mode %s. Check the production binding.\n' "$mode" >&2; exit 1 ;;
esac
revalidate='public,max-age=0,must-revalidate'
printf 'Publishing to %s via distribution %s\n' "$origin" "$distribution"

# Hashed assets survive rollbacks. Always overwrite mutable files, including
# same-size edits or older bytes republished from a previous release.
aws_site s3 sync dist/_astro/ "$origin/_astro/" --cache-control 'public,max-age=31536000,immutable' --only-show-errors
aws_site s3 cp dist/ "$origin/" --recursive --exclude '_astro/*' --exclude '.prerender/*' --exclude '*.html' --cache-control "$revalidate" --only-show-errors
aws_site s3 cp dist/ "$origin/" --recursive --exclude '*' --include '*.html' --exclude '_astro/*' --exclude '.prerender/*' --content-type 'text/html; charset=utf-8' --cache-control "$revalidate" --only-show-errors
if [[ "$mode" == managed ]]; then
  # Only the dedicated, workflow-managed bucket supports pruning retired routes.
  aws_site s3 sync dist/ "$origin/" --delete --exclude '*' --include 'index.html' --include '*/index.html' --exclude '_astro/*' --exclude 'assets/*' --exclude '.prerender/*' --cache-control "$revalidate" --only-show-errors
  if [[ "$publish_dns" == false ]]; then deploy_stack true; fi
fi
invalidation=$(aws_site cloudfront create-invalidation --distribution-id "$distribution" --paths '/*' --query Invalidation.Id --output text)
aws_site cloudfront wait invalidation-completed --distribution-id "$distribution" --id "$invalidation"

# A 200 can still be a stale page. Compare the public response with this release.
confirm_public_file() {
  local route=$1 file=$2 attempt
  for attempt in {1..12}; do
    if curl --fail --silent --show-error --compressed --max-time 15 "$site_url$route" | cmp -s - "$file"; then return 0; fi
    if (( attempt < 12 )); then sleep 5; fi
  done
  printf 'Published bytes could not be confirmed at %s%s\n' "$site_url" "$route" >&2
  return 1
}

confirm_public_file / dist/index.html
confirm_public_file /resume/ dist/resume/index.html
confirm_public_file /resume.pdf dist/resume.pdf
printf 'Deployment complete: %s\n' "$site_url"
