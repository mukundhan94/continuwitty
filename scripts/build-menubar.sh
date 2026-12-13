#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
# Homebrew already confines the build; macOS disallows a nested sandbox-exec.
if [ "${CONTINUWITTY_HOMEBREW_BUILD:-0}" = "1" ]; then
  swift build --disable-sandbox --package-path macos -c release --product ContinuwittyMenu
else
  swift build --package-path macos -c release --product ContinuwittyMenu
fi
app="${1:-bin/Continuwitty.app}"
mkdir -p "$app/Contents/MacOS"
cp macos/.build/release/ContinuwittyMenu "$app/Contents/MacOS/ContinuwittyMenu"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.continuwitty.menubar</string>
<key>CFBundleName</key><string>Continuwitty</string>
<key>CFBundleExecutable</key><string>ContinuwittyMenu</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSUIElement</key><true/>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$app"
