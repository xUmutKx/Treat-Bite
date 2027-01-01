#!/usr/bin/env bash
# Builds treat-bite.apk without Gradle. Uses $ANDROID_HOME when present, otherwise Debian's SDK packages.
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -n "$SDK" ] && [ -d "$SDK/build-tools" ]; then
  BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"; PL="$SDK/platforms/$(ls "$SDK/platforms" | grep -E '^android-[0-9]+$' | sort -V | tail -1)/android.jar"
  AAPT="$BT/aapt"; ALIGN="$BT/zipalign"; SIGN="$BT/apksigner"; dex(){ "$BT/d8" --release --min-api 26 --lib "$PL" --output out/dex $(find out/cls -name '*.class'); }
else
  PL="$(ls /usr/lib/android-sdk/platforms/*/android.jar | tail -1)"; AAPT=aapt; ALIGN=zipalign; SIGN=apksigner; dex(){ dalvik-exchange --dex --min-sdk-version=26 --output=out/dex/classes.dex out/cls; }
fi
echo "platform: $PL"
rm -rf out; mkdir -p out/gen out/cls out/dex out/assets; cp -r ../web out/assets/web; rm -f out/assets/web/sw.js
"$AAPT" package -f -m -J out/gen -M AndroidManifest.xml -S res -I "$PL"
CP=""
if ! unzip -l "$PL" | grep -q android/webkit/RenderProcessGoneDetail.class; then # API 23 jar: compile against a stub
  mkdir -p out/stub/src/android/webkit out/stub/cls; echo 'package android.webkit; public class RenderProcessGoneDetail {}' > out/stub/src/android/webkit/RenderProcessGoneDetail.java
  javac -nowarn -source 8 -target 8 -d out/stub/cls out/stub/src/android/webkit/RenderProcessGoneDetail.java; CP="-classpath out/stub/cls"
fi
javac -nowarn -source 8 -target 8 -bootclasspath "$PL" $CP -d out/cls $(find src out/gen -name '*.java')
dex
"$AAPT" package -f -M AndroidManifest.xml -S res -A out/assets -I "$PL" -F out/raw.apk
(cd out/dex && "$AAPT" add ../raw.apk classes.dex >/dev/null)
"$ALIGN" -f 4 out/raw.apk out/aligned.apk
"$SIGN" sign --ks treatbite.jks --ks-pass pass:treatbite --key-pass pass:treatbite --out treat-bite.apk out/aligned.apk
"$SIGN" verify --verbose treat-bite.apk | head -4; ls -la treat-bite.apk
