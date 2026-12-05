#!/usr/bin/env bash
# Deploy the built blog as a Worker with Static Assets via Alchemy.
#
#   bash scripts/deploy-site.sh staging [--dry-run]
#   bash scripts/deploy-site.sh production [--dry-run]
set -euo pipefail

environment=${1:-}
if (( $# < 1 || $# > 2 )) ||
  [[ "$environment" != staging && "$environment" != production ]] ||
  [[ $# == 2 && "$2" != --dry-run ]]; then
  echo "Usage: bash scripts/deploy-site.sh {staging|production} [--dry-run]" >&2
  exit 2
fi

if [[ "$environment" == staging ]]; then
  host="blog.staging.umstek.com"
else
  host="blog.umstek.com"
fi

cd "$(dirname "${BASH_SOURCE[0]}")/.."
NODE_ENV=production bun run build

if [[ ${2:-} == --dry-run ]]; then
  bunx alchemy plan --stage "$environment" --adopt --no-input
  exit
fi

bunx alchemy deploy --stage "$environment" --yes --adopt --no-input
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
