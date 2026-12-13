#!/bin/bash
# Builds PadSeek.app (universal) into ./build
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/PadSeek.app/Contents/MacOS
for arch in arm64 x86_64; do
  swiftc -O -target ${arch}-apple-macos12.0 Sources/*.swift -o build/PadSeek-${arch} \
    -framework AppKit -framework GameController -framework ApplicationServices -framework CoreHaptics -framework Network
done
lipo -create build/PadSeek-arm64 build/PadSeek-x86_64 -output build/PadSeek.app/Contents/MacOS/PadSeek
cp Info.plist build/PadSeek.app/Contents/Info.plist
# Sign with the stable local identity if this Mac has one (keeps the
# Accessibility permission across rebuilds); otherwise ad-hoc (CI).
KC="$HOME/Library/Keychains/padseek-signing.keychain-db"
if [ -f "$KC" ] && security unlock-keychain -p padseek "$KC" 2>/dev/null; then
  codesign --force --deep --keychain "$KC" --sign "PadSeek Local Signing" build/PadSeek.app
else
  codesign --force --deep --sign - build/PadSeek.app
fi
(cd build && ditto -c -k --keepParent PadSeek.app PadSeek.zip)
echo "Built build/PadSeek.zip"
