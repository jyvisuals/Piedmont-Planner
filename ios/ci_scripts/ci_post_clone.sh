#!/bin/sh
# Xcode Cloud runs this before every TestFlight build. Same idea as RepSet's: test first, then number the build.
set -e
cd "$CI_PRIMARY_REPOSITORY_PATH"
export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1
command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || brew install node
# a failing test stops the build here, so nothing broken reaches TestFlight
node --test tests/phone/*.test.mjs
# 1.0.<build number>, for the app and the widget alike
V="1.0.${CI_BUILD_NUMBER:-0}"
sed -i '' "s/^MARKETING_VERSION = .*/MARKETING_VERSION = $V/" ios/Config/Shared.xcconfig
grep -q "^MARKETING_VERSION = $V$" ios/Config/Shared.xcconfig
echo "Version $V"
# TestFlight's "What to Test" note comes from ios/notes.txt
mkdir -p ios/TestFlight
{ echo "Planner $V"; cat ios/notes.txt; } > ios/TestFlight/WhatToTest.en-US.txt
