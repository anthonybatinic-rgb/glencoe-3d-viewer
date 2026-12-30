#!/bin/zsh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ICON="$ROOT/resources/icon.png"
FG="$ROOT/resources/icon-foreground.png"
SPLASH="$ROOT/resources/splash.png"

sips -z 1024 1024 "$ICON" --out "$ROOT/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png" >/dev/null

# Launch splash images used by the storyboard asset name Splash.
SPLASHSET="$ROOT/ios/App/App/Assets.xcassets/Splash.imageset"
mkdir -p "$SPLASHSET"
sips -z 2732 2732 "$SPLASH" --out "$SPLASHSET/splash-2732x2732.png" >/dev/null
sips -z 2732 2732 "$SPLASH" --out "$SPLASHSET/splash-2732x2732-1.png" >/dev/null
sips -z 2732 2732 "$SPLASH" --out "$SPLASHSET/splash-2732x2732-2.png" >/dev/null
cat > "$SPLASHSET/Contents.json" <<'EOF'
{
  "images" : [
    { "filename" : "splash-2732x2732.png", "idiom" : "universal", "scale" : "1x" },
    { "filename" : "splash-2732x2732-1.png", "idiom" : "universal", "scale" : "2x" },
    { "filename" : "splash-2732x2732-2.png", "idiom" : "universal", "scale" : "3x" }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
EOF

typeset -A SIZES
SIZES=(mdpi 48 hdpi 72 xhdpi 96 xxhdpi 144 xxxhdpi 192)
typeset -A FGSIZES
FGSIZES=(mdpi 108 hdpi 162 xhdpi 216 xxhdpi 324 xxxhdpi 432)

for dens size in ${(kv)SIZES}; do
  dir="$ROOT/android/app/src/main/res/mipmap-$dens"
  mkdir -p "$dir"
  sips -z "$size" "$size" "$ICON" --out "$dir/ic_launcher.png" >/dev/null
  sips -z "$size" "$size" "$ICON" --out "$dir/ic_launcher_round.png" >/dev/null
done
for dens size in ${(kv)FGSIZES}; do
  dir="$ROOT/android/app/src/main/res/mipmap-$dens"
  sips -z "$size" "$size" "$FG" --out "$dir/ic_launcher_foreground.png" >/dev/null
done

# Splash drawables for the Android launch theme.
for dens in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  dir="$ROOT/android/app/src/main/res/drawable-$dens"
  mkdir -p "$dir"
  sips -z 480 480 "$ICON" --out "$dir/splash.png" >/dev/null
done
mkdir -p "$ROOT/android/app/src/main/res/drawable"
cp "$ROOT/android/app/src/main/res/drawable-xxhdpi/splash.png" "$ROOT/android/app/src/main/res/drawable/splash.png"

echo "Installed Glencoe icons and splash images"
