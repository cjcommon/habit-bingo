#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/apps/web"
ANDROID="$WEB/android"
AAB="$ANDROID/app/build/outputs/bundle/release/app-release.aab"

# shellcheck source=deploygate-upload.sh
source "$ROOT/scripts/deploygate-upload.sh"

export JAVA_HOME="${JAVA_HOME:-/usr/local/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-/usr/local/share/android-commandlinetools}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

if [[ ! -f "$ANDROID/keystore.properties" ]]; then
  echo "Missing $ANDROID/keystore.properties" >&2
  echo "Create it with: ANDROID_KEYSTORE_PASSWORD='...' bash scripts/generate-android-keystore.sh" >&2
  echo "Or copy keystore.properties.example → keystore.properties" >&2
  exit 1
fi

echo "==> Build web assets"
cd "$ROOT"
pnpm --filter @habit-bingo/web build

echo "==> Capacitor sync (android)"
cd "$WEB"
pnpm exec cap sync android

echo "==> Build signed release AAB"
cd "$ANDROID"
./gradlew bundleRelease

if [[ ! -f "$AAB" ]]; then
  echo "AAB not found: $AAB" >&2
  exit 1
fi

echo ""
echo "AAB built: $AAB"
echo "Size: $(du -h "$AAB" | cut -f1)"

upload_to_deploygate "$AAB" "習慣ビンゴ release AAB"
