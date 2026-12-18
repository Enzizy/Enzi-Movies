#!/bin/bash
set -euo pipefail

# Exercise the installed app, including WebKit's custom origin and ES module loading.
device=$(xcrun simctl list devices available --json | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
print(next(d["udid"] for runtime, group in devices.items() if ".iOS-" in runtime
           for d in group if d["name"].startswith("iPhone")))
')
xcrun simctl bootstatus "$device" -b
build="$RUNNER_TEMP/EnziSimulator"
xcodebuild -quiet -project ios/EnziMovies.xcodeproj -scheme EnziMovies \
  -configuration Debug -destination "platform=iOS Simulator,id=$device" \
  -derivedDataPath "$build" build
xcrun simctl install "$device" "$build/Build/Products/Debug-iphonesimulator/EnziMovies.app"
xcrun simctl launch "$device" com.enzizy.EnziMovies

xcrun swiftc ios/Tests/ReadSetup.swift -o "$RUNNER_TEMP/read-setup"
for attempt in {1..8}; do
  sleep 3
  xcrun simctl io "$device" screenshot "$RUNNER_TEMP/launch.png"
  if "$RUNNER_TEMP/read-setup" "$RUNNER_TEMP/launch.png"; then
    exit 0
  fi
done
echo "The simulator did not reach the token screen."
exit 1
