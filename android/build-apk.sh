#!/usr/bin/env bash
# 보드 아카이브 APK(웹 껍데기) 만들기. GitHub Actions "Build Board Archive APK"가 부른다.
#   android/build-apk.sh ICON.png KEYSTORE.p12 OUTPUT.apk   (키 비밀번호는 표준 입력으로)
set -euo pipefail
if [[ $# != 3 ]]; then echo "Usage: $0 ICON.png SIGNING_KEYSTORE OUTPUT.apk" >&2; exit 2; fi
source_dir=$(cd "$(dirname "$0")" && pwd)
build_tools="${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"
android_jar="${ANDROID_HOME}/platforms/android-35/android.jar"
icon=$1; keystore=$2; output=$3
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
cp -R "$source_dir/res" "$work/res"
for entry in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
    density=${entry%:*}; size=${entry#*:}
    mkdir -p "$work/res/drawable-$density"
    convert "$icon" -auto-orient -resize "${size}x${size}" -gravity center -background none -extent "${size}x${size}" "PNG32:$work/res/drawable-$density/archive_icon.png"
done
"$build_tools/aapt2" compile --dir "$work/res" -o "$work/resources.zip"
"$build_tools/aapt2" link -I "$android_jar" --manifest "$source_dir/AndroidManifest.xml" -o "$work/resources.apk" "$work/resources.zip"
mkdir -p "$work/classes" "$work/dex"
javac -source 17 -target 17 -encoding UTF-8 -classpath "$android_jar" -d "$work/classes" "$source_dir/src/kr/boardarchive/app/"*.java
(cd "$work/classes" && jar -cf "$work/classes.jar" .)
"$build_tools/d8" --min-api 23 --lib "$android_jar" --output "$work/dex" "$work/classes.jar"
zip -qj "$work/resources.apk" "$work/dex/classes.dex"
"$build_tools/zipalign" -f 4 "$work/resources.apk" "$work/aligned.apk"
"$build_tools/apksigner" sign --ks "$keystore" --ks-key-alias boardarchive --out "$output" "$work/aligned.apk"
"$build_tools/apksigner" verify --verbose "$output"
