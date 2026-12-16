# Little Time for iOS: scope

Status: scoping + skeleton, 2026-12-16. Nothing here has been built in Xcode yet.
Next step: **build on the Mac** (see "Next step" at the end).

## Why a native app

The PWA works, and it stays. What it can't do is the one thing a timer most needs:
**chime when the phone locks or the app goes to the background.** A web app can only
play sound in the foreground (README, "Limitations"). Native iOS fixes that with a
scheduled local notification, and later with AlarmKit. The second reason is
distribution: the Little family (Little Look first) sells through the App Store
under Justin's individual developer account, and Little Time is the natural second
app.

Everything else about the product is already decided by the PWA and carries over
unchanged: parents configure, children observe; timestamps, not ticks; local only,
no accounts, no analytics.

## v1 scope (what the skeleton already sketches)

| Area | PWA today | iOS v1 | In skeleton? |
| --- | --- | --- | --- |
| Timer rules | `src/timer/engine.ts` | `LittleTimeCore/TimerEngine.swift`, a line-for-line port | Yes, 13 ported tests pass |
| Persistence | `localStorage`, defensive parse | `UserDefaults` + `Codable`, malformed → Setup | Yes, 4 tests pass |
| Screens | Setup, Ready, Running/Paused, All done, Parent Settings | Same five, SwiftUI | Yes, first pass |
| Shapes | Clock, Drain, Moon (SVG on a 200 grid) | Same, SwiftUI `Shape`s on the same grid | Yes |
| Start | Child's tap, on lift, any length or drift (PR #2) | `DragGesture(minimumDistance: 0).onEnded` | Yes |
| Adult gestures | Press-and-hold wordmark, Back, control bar, Restart, End | `onLongPressGesture` with a light haptic | Yes |
| Chime | Web Audio C5 + G5 | Same tones rendered to `chime.wav` (`ios/scripts/make-assets.py`) | Yes |
| **Chime when locked/backgrounded** | Not possible | Local notification at `endsAt`, sound = the same `chime.wav` | Yes |
| Keep screen on | Wake Lock API | `isIdleTimerDisabled` while running | Yes |
| Activities ("Then: Bath") | Lucide icons | SF Symbols stand-ins | Yes, icons need a design pass |
| Lock the child in | Can't | Point parents at Guided Access (text only, like Little Look) | Yes, in Settings |
| Icon | `scripts/icon.svg` | Same drawing at 1024 px, opaque | Yes |
| Privacy manifest | n/a | `PrivacyInfo.xcprivacy`, UserDefaults reason CA92.1, no tracking | Yes |

Platform: iPhone only, portrait, iOS 18+, same as Little Look. Bundle id
`com.justinmeeds.littletime`, team copied from Little Look.

## Out of v1 (named so it doesn't creep in)

- **AlarmKit** (iOS 26): system alarm UI, Lock Screen and Dynamic Island countdown,
  can break through silent mode and Focus. Strong fit for v1.1 behind
  `#available(iOS 26, *)`; needs its own usage-description string and a
  permission prompt, and Apple's forums show some reliability reports on locked
  devices. Decide after v1 is on a real phone.
- Live Activity of the shrinking shape (comes with AlarmKit, or ActivityKit alone).
- iPad and landscape. The layouts are single-column and would work, but test cost doubles.
- Widgets, Watch, Siri/Shortcuts, multiple timers, custom sounds, sync of any kind.
- Moving the PWA onto shared code. The two stay separate; `engine.ts` and
  `TimerEngine.swift` share tests by copy, and a rule change edits both.

## How it's laid out

```
ios/
  LittleTime.xcodeproj        Xcode 26, objectVersion 77, file-system-synchronized groups
  LittleTime/                 the app: SwiftUI views, AppModel, chime, notifications, assets
  LittleTimeCore/             Swift package: engine, models, persistence, tests (no UIKit)
  scripts/make-assets.py      regenerates AppIcon.png and chime.wav
```

The app target compiles `LittleTimeCore/Sources/LittleTimeCore` directly through a
second synchronized group, so there's one copy of the rules and no package linking
in the project file. `swift test` in `ios/LittleTimeCore` runs the rules anywhere,
including Linux and CI; that's how the 17 tests were run from the cloud.

`AppModel` is the boundary: it owns state, persists every transition, and does the
side effects the pure engine leaves out (schedule/cancel the notification, chime once,
keep the screen on). Views only call its methods.

### Chime-once, across three paths

The PWA's "chime exactly once" rule gets harder natively because a notification can
chime while the app is suspended:

1. **Foreground at the end:** the view's sleep-until task calls `reconcile`; the app
   plays the chime and suppresses the notification banner (`willPresent` → `[]`).
2. **Backgrounded or locked at the end:** the notification plays `chime.wav`. On return,
   `sceneChanged` lands on All done and marks the chime played without replaying it.
3. **App killed, relaunched after the end:** `init` reconciles to All done and marks it
   played, for the same reason.

If notifications are denied, paths 2 and 3 are silent and the app still shows All done,
the same as the PWA today.

## Decisions for Justin (none block the Mac build)

1. **Silent switch.** Skeleton uses the `.ambient` audio session, so the in-app chime
   respects the silent switch, like the PWA. A parent might want it to sound anyway.
   Recommendation: keep `.ambient` for v1 and revisit with AlarmKit.
2. **Price.** Recommendation: copy Little Look: free download, one-time "Full Access"
   unlock in Parent Settings only (e.g. free = Clock shape and presets; unlock = Drain,
   Moon, activities, custom minutes). The alternative is a small paid-up-front price,
   which is simpler but sells worse. No StoreKit code is in the skeleton yet.
3. **Notification permission timing.** Skeleton asks the first time the parent taps
   Ready, while the adult still holds the phone. The child never sees a system prompt.
4. **Name.** "Little Time" on the App Store needs a name-availability check
   (yours, in App Store Connect, with the other brand checks).

## Risks

- **Unbuilt.** No Xcode in the cloud. The Swift was syntax-checked and the core was
  compiled and tested with Swift 6.1 on Linux, but SwiftUI views and the project file
  have not been compiled. Expect a handful of fixes on the first Mac build.
- **Hand-made project file.** `project.pbxproj` was derived from Little Look's working
  one (same Xcode 26 layout, renamed, new ids, a second synchronized group). If Xcode
  refuses it, recreate the project in Xcode (iOS App, SwiftUI, name LittleTime, in
  `ios/`), then add `LittleTimeCore/Sources/LittleTimeCore` as a folder to the target.
- **Toddler gestures on real glass.** The start-on-lift fix came from watching a real
  child. Repeat that test on the native build before anything else.

## Next step: build on the Mac

One Mac-lane task, after `git pull` on `main`:

```sh
cd ~/repos/little-time/ios
open LittleTime.xcodeproj    # or the CLI build below
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
xcodebuild -project LittleTime.xcodeproj -scheme LittleTime -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -configuration Debug build \
  CODE_SIGNING_ALLOWED=NO
(cd LittleTimeCore && swift test)
```

Done when: zero errors and zero warnings in Debug and Release (Little Look's bar),
`swift test` passes, and on a simulator a 1-minute timer chimes once in the foreground
and once (via the notification) after locking. Then: Akari test on a real phone.
