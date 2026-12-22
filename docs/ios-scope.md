# Little Time for iOS: scope

Status: feature-complete for 1.0, 2026-12-21. GitHub's Mac runner builds it and
screenshots every screen (`.github/workflows/ios-app.yml`). Nobody has run it by hand yet.
Next step: **run it on the Mac and a real phone** (see "Next step" at the end).
Store text: [`marketing/`](../marketing/app-store-listing.md).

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

## v1 scope

| Area | PWA today | iOS v1 | Done? |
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
| Activities ("Then: Bath") | Lucide icons | Eight pictures drawn for the app, SVG in the asset catalog | Yes |
| Lock the child in | Can't | Point parents at Guided Access (text only, like Little Look) | Yes, in Settings |
| Icon | `scripts/icon.svg` | Same drawing at 1024 px, opaque | Yes |
| Full Access | n/a | StoreKit 2 one-time unlock in Parent Settings; rules in `LittleTimeCore/Access.swift` | Yes |
| VoiceOver, large text | ARIA labels | Labels on every control, coarse time wording, layouts that reflow | Yes |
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
including Linux and CI.

`AppModel` is the boundary: it owns state, persists every transition, and does the
side effects the pure engine leaves out (schedule/cancel the notification, chime once,
keep the screen on). Views only call its methods.

### Chime-once, across three paths

The PWA's "chime exactly once" rule gets harder natively because a notification can
chime while the app is suspended:

1. **Foreground at the end:** the view's sleep-until task calls `reconcile`; the app
   plays the chime and suppresses the notification banner (`willPresent` → `[]`).
2. **Backgrounded or locked at the end:** the notification plays `chime.wav`. On return,
   `becameActive` lands on All done and marks the chime played without replaying it.
3. **App killed, relaunched after the end:** `init` reconciles to All done and marks it
   played, for the same reason.

iOS keeps an app running for a few seconds after the phone locks. A timer that ends in
that gap belongs to path 2, so `reconcile` does nothing while backgrounded. Control
Center and call banners only make the app inactive, so path 1 still applies.

If notifications are denied, paths 2 and 3 are silent and the app still shows All done,
the same as the PWA today.

## Choices Justin can still change

Built on the recommended answers. Each is small to change before 1.0.

1. **Silent switch.** The chime respects it (`.ambient` audio session), like the PWA.
   Revisit with AlarmKit.
2. **Price and split.** Free download, one-time Full Access at US$4.99, as in Little Look.
   Free = Clock and the six presets. Full Access = Drain, Moon, activities, any length.
   The split is `Access.swift`; the price is set in App Store Connect only.
3. **Notification permission.** Asked the first time the parent taps Ready, and
   the shape appears only once it's answered. The child never sees a system prompt.
4. **Name.** "Little Time" needs a check in App Store Connect; "Little Timer" has been used.
5. **Kids Category.** Not for 1.0. It would need a stronger gate before the purchase.

Locked choices are visible on Setup with a lock, and one line points to Parent Settings.
Setup never shows a price or a buy button.

## Risks

- **Purchase flow is unproven.** It compiles and follows Little Look's code, but no
  purchase, refund or restore has been run. Test with `LittleTime.storekit` in Xcode.
- **Toddler gestures on real glass.** The start-on-lift fix came from watching a real
  child. Repeat that test on the native build before anything else.

## Next step: run it on the Mac

Open `ios/LittleTime.xcodeproj` and run the LittleTime scheme (it uses
`ios/LittleTime.storekit`, so purchases are free test ones). Check:

1. Parent Settings shows a price. Buy: the locks on Setup go away. Relaunch: still unlocked.
2. Xcode → Debug → StoreKit → Manage Transactions, refund it: the locks come back.
   Buy again, delete the app, reinstall, Restore purchase: unlocked.
3. A 1-minute timer chimes once with the app open, once when locked, and once when
   locked about 3 seconds before the end.
4. On a real phone: the chime, the silent switch, and a small child starting it.
