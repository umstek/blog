#!/usr/bin/env bash
# Deploy the built blog as a Worker with Static Assets.
#
#   bash scripts/deploy-site.sh staging [--dry-run]
#   bash scripts/deploy-site.sh production [--dry-run]
#
# Both environments build identically: the canonical site URL in
# astro.config.mjs is the production one, so staging pages carry
# production canonical/sitemap/RSS links and never get indexed as
# separate content.
set -euo pipefail

environment=${1:-}
if (( $# < 1 || $# > 2 )) ||
  [[ "$environment" != staging && "$environment" != production ]] ||
  [[ $# == 2 && "$2" != --dry-run ]]; then
  echo "Usage: bash scripts/deploy-site.sh {staging|production} [--dry-run]" >&2
  exit 2
fi

project=blog
compatibility_date="2026-12-01"
workers_dev=false
if [[ "$environment" == staging ]]; then
  worker="$project-staging"
  host="blog.staging.umstek.com"
else
  worker="$project"
  host="blog.umstek.com"
fi

cf_cli="$(command -v cf)"
cd "$(dirname "${BASH_SOURCE[0]}")/.."
NODE_ENV=production bun run build

work_dir="$(mktemp -d)"
trap 'rm -rf "$work_dir"' EXIT
cp -a dist "$work_dir/assets"

# Keep the deployment configuration isolated from repository defaults.
cd "$work_dir"
printf '{"type":"module"}
' > package.json
cat > cloudflare.config.ts <<EOF
export default {
  worker: {
    name: "$worker",
    compatibilityDate: "$compatibility_date",
    domains: ["$host"],
    workersDev: $workers_dev,
    assets: { htmlHandling: "auto-trailing-slash" },
  },
};
EOF
if [[ ${2:-} == --dry-run ]]; then
  node "$cf_cli" deploy ./assets --mode "$environment" --dry-run
  exit
fi

node "$cf_cli" deploy ./assets --mode "$environment"
for path in / /rss.xml /posts/ /archives/; do
  response=$(curl --fail --silent --show-error --retry 8 --retry-all-errors \
    --retry-delay 5 --retry-max-time 75 --max-time 15 --output /dev/null \
    --write-out '%{http_code} %{redirect_url}' "https://$host$path")
  if [[ "$response" == "200 " ]]; then
    echo "Verified https://$host$path"
  elif [[ "$environment" == staging &&
    "$response" == "302 https://"*.cloudflareaccess.com/cdn-cgi/access/login/* ]]; then
    echo "Cloudflare Access sign-in verified for https://$host$path"
  else
    echo "Unexpected edge response for https://$host$path" >&2
    exit 1
  fi
done
