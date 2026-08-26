#!/usr/bin/env bash
# Android リリース用 keystore を生成し、keystore.properties を書き出す
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID="$ROOT/apps/web/android"
KEYSTORE="$ANDROID/release.keystore"
PROPS="$ANDROID/keystore.properties"

if [[ -f "$KEYSTORE" ]]; then
  echo "Already exists: $KEYSTORE" >&2
  echo "Remove it first if you intend to regenerate." >&2
  exit 1
fi

STORE_PASS="${ANDROID_KEYSTORE_PASSWORD:-}"
KEY_PASS="${ANDROID_KEY_PASSWORD:-$STORE_PASS}"
ALIAS="${ANDROID_KEY_ALIAS:-habitbingo}"
DNAME="${ANDROID_KEY_DNAME:-CN=Habit Bingo, OU=Mobile, O=CosmoJapan, L=Tokyo, ST=Tokyo, C=JP}"

if [[ -z "$STORE_PASS" ]]; then
  echo "Set ANDROID_KEYSTORE_PASSWORD (and optionally ANDROID_KEY_PASSWORD)." >&2
  echo "Example:" >&2
  echo "  ANDROID_KEYSTORE_PASSWORD='your-secret' bash scripts/generate-android-keystore.sh" >&2
  exit 1
fi

if [[ -z "$KEY_PASS" ]]; then
  KEY_PASS="$STORE_PASS"
fi

echo "==> Generating $KEYSTORE"
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass "$STORE_PASS" \
  -keypass "$KEY_PASS" \
  -dname "$DNAME"

cat > "$PROPS" <<EOF
storeFile=release.keystore
storePassword=${STORE_PASS}
keyAlias=${ALIAS}
keyPassword=${KEY_PASS}
EOF

echo ""
echo "Created:"
echo "  $KEYSTORE"
echo "  $PROPS"
echo ""
echo "IMPORTANT: Back up the keystore and passwords offline. Lost keys cannot publish updates."
echo "These files are gitignored — do not commit them."
echo ""
echo "Next: register the SHA-1/SHA-256 in Firebase (Android app) for Google Sign-In."
keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" -storepass "$STORE_PASS" 2>/dev/null \
  | grep -E 'SHA1:|SHA256:' || true
