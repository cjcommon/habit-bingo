#!/usr/bin/env bash
# DeployGate へアップロードする共通関数
upload_to_deploygate() {
  local file="$1"
  local label="$2"

  if [[ ! -f "$file" ]]; then
    echo "Skip upload ($label): file not found: $file" >&2
    return 1
  fi

  if [[ -z "${DEPLOYGATE_API_TOKEN:-}" || -z "${DEPLOYGATE_USER:-}" ]]; then
    echo "Skip upload ($label): DEPLOYGATE_USER / DEPLOYGATE_API_TOKEN not set"
    return 0
  fi

  echo ""
  echo "==> Upload to DeployGate: $label"
  local response
  response=$(curl -sS -X POST \
    "https://deploygate.com/api/users/${DEPLOYGATE_USER}/apps" \
    -F "file=@${file}" \
    -F "token=${DEPLOYGATE_API_TOKEN}" \
    -F "message=${DEPLOYGATE_MESSAGE:-${label}}")

  echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"

  local url
  url=$(echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('results',{}).get('link',''))" 2>/dev/null || true)
  if [[ -n "$url" ]]; then
    echo "Download ($label): $url"
  fi
}
