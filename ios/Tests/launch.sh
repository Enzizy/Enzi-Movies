#!/bin/bash
set -euo pipefail

# Compile first. Booting a simulator competes with the compiler for runner memory.
xcrun swiftc ios/Tests/ReadSetup.swift -o "$RUNNER_TEMP/read-setup"
build="$RUNNER_TEMP/EnziSimulator"
xcodebuild -quiet -project ios/EnziMovies.xcodeproj -scheme EnziMovies \
  -configuration Debug -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$build" ONLY_ACTIVE_ARCH=NO ARCHS=arm64 build

# Exercise the installed app, including WebKit's custom origin and ES module loading.
device=$(xcrun simctl list devices available --json | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
phones = [(runtime, d) for runtime, group in devices.items() if ".iOS-" in runtime
          for d in group if d["name"].startswith("iPhone")]
print(min(phones, key=lambda pair: (".iOS-18-" not in pair[0], pair[1]["name"] != "iPhone 15"))[1]["udid"])
')
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$build/Build/Products/Debug-iphonesimulator/EnziMovies.app"
xcrun simctl launch "$device" com.enzizy.EnziMovies

for attempt in {1..8}; do
  sleep 3
  xcrun simctl io "$device" screenshot "$RUNNER_TEMP/launch.png"
  if "$RUNNER_TEMP/read-setup" "$RUNNER_TEMP/launch.png"; then
    exit 0
  fi
done
echo "The simulator did not reach the token screen."
exit 1
