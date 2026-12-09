#!/bin/bash
# Builds PadSeek.app (universal) into ./build
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/PadSeek.app/Contents/MacOS
for arch in arm64 x86_64; do
  swiftc -O -target ${arch}-apple-macos12.0 Sources/main.swift -o build/PadSeek-${arch} \
    -framework AppKit -framework GameController -framework ApplicationServices -framework CoreHaptics
done
lipo -create build/PadSeek-arm64 build/PadSeek-x86_64 -output build/PadSeek.app/Contents/MacOS/PadSeek
cp Info.plist build/PadSeek.app/Contents/Info.plist
codesign --force --deep --sign - build/PadSeek.app
(cd build && ditto -c -k --keepParent PadSeek.app PadSeek.zip)
echo "Built build/PadSeek.zip"
