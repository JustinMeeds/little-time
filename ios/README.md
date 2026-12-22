# Little Time for iOS

Native SwiftUI version of the PWA in the repo root. Scope, decisions and the
first-build checklist: [docs/ios-scope.md](../docs/ios-scope.md).

- `LittleTime.xcodeproj`: the app (iPhone, iOS 18+). Files added under `LittleTime/`
  or `LittleTimeCore/Sources/LittleTimeCore/` are picked up automatically.
- `LittleTimeCore/`: the timer rules, a port of `src/timer/engine.ts`. Test with
  `cd LittleTimeCore && swift test` (macOS or Linux; on Linux,
  `docker run --rm -v "$PWD/..":/ios -w /ios/LittleTimeCore swift:6.1-noble swift test`).
- `LittleTime.storekit`: test purchases when run from Xcode. Not part of the app.
- `scripts/screenshots.py`: every screen from the simulator, for checking and for the store.
- `scripts/make-assets.py`: regenerates the icon and `chime.wav` (needs Pillow).

Build:

```sh
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
xcodebuild -project LittleTime.xcodeproj -scheme LittleTime -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -configuration Debug build \
  CODE_SIGNING_ALLOWED=NO
```

If a rule changes in `engine.ts`, change `TimerEngine.swift` and both test files too.
