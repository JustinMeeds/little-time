# Little Time: screenshot shot list

A script takes these in the simulator. Nobody has to tap through the app:

```sh
# From the repo root, after a Debug build with -derivedDataPath /tmp/lt
APP=/tmp/lt/Build/Products/Debug-iphonesimulator/LittleTime.app
python3 ios/scripts/screenshots.py "$APP" ~/Desktop/little-time/large "iPhone 18 Pro Max"
python3 ios/scripts/screenshots.py "$APP" ~/Desktop/little-time/medium "iPhone 18 Pro"
```

GitHub also runs it on every iOS change: open the "iOS app build" run and
download `screenshots` (large size).

## Sizes

[Apple's page](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
names the medium size as required. Upload both, so the big phones don't get a
scaled-up picture. Portrait, 1 to 10 per size. The app is iPhone only.

| Set | Simulator | Pixels |
|---|---|---|
| Large | iPhone 18 Pro Max | 1320 × 2868 (checked) |
| Medium | iPhone 18 Pro | 1206 × 2622 (check the first one) |

## Shots, in upload order

The first three show in search results, so they carry the idea on their own.
Captions are text added above the screen in a design tool. The main line is
optional. The small line "Shown with Full Access" is not, on any shot marked ✱:
guideline 2.3.2 wants screenshots to say when a feature needs a purchase.

| File | Screen | Caption |
|---|---|---|
| `01-running-clock` ✱ | Clock a little over half full, "Then: Bath" | Time they can see |
| `02-ready-moon` ✱ | Full moon, "Tap to start" | They start it themselves |
| `03-running-moon` ✱ | Moon waning, "Then: Bed" | A calm way to say almost bedtime |
| `04-running-drain` ✱ | Vessel half empty, "Then: Clean up" | They know what comes next |
| `05-setup` ✱ | Length, shape and activity choices | Ready in a few taps |
| `06-all-done` ✱ | Empty shape, "All done" | One soft chime, and done |

Files named `check-…` are for checking the free layout and large text. Don't
upload them.

The in-app purchase needs its own review screenshot, which the script can't
take: run the app from Xcode, hold "Little Time" for one second, and capture
Parent Settings with the price showing.

## Before uploading

- Shots marked ✱ show Full Access features (the Moon and Drain shapes, and the
  "Then" picture). Add the small line, and leave the description's paragraph
  about the purchase in.
- No caption mentions a price or "free" (2.3.7), or says the app is for
  children (2.3.8).
- The status bar reads 9:41 in every shot.
- No lock icons in any uploaded shot.
