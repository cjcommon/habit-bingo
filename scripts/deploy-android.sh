#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/apps/web"
ANDROID="$WEB/android"
APK="$ANDROID/app/build/outputs/apk/debug/app-debug.apk"

export JAVA_HOME="${JAVA_HOME:-/usr/local/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-/usr/local/share/android-commandlinetools}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

# shellcheck source=deploygate-upload.sh
source "$ROOT/scripts/deploygate-upload.sh"

echo "==> Build web assets"
cd "$ROOT"
pnpm --filter @habit-bingo/web build

echo "==> Capacitor sync (android)"
cd "$WEB"
"$WEB/node_modules/.bin/cap" sync android

echo "==> Build debug APK"
cd "$ANDROID"
./gradlew assembleDebug

if [[ ! -f "$APK" ]]; then
  echo "APK not found: $APK" >&2
  exit 1
fi

echo ""
echo "APK built: $APK"
echo "Size: $(du -h "$APK" | cut -f1)"

upload_to_deploygate "$APK" "習慣ビンゴ debug"
