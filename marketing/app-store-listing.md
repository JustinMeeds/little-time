# Little Time: App Store Connect listing copy

Paste-ready text for App Store Connect (ASC). Checked against the code on
2026-12-22: `Access.swift`, `SettingsView`, `CompletionNotifier`,
`PrivacyInfo.xcprivacy` and the project build settings.

- [`privacy-policy.md`](privacy-policy.md): privacy policy text
- [`support-page.md`](support-page.md): support page text
- [`screenshot-shot-list.md`](screenshot-shot-list.md): what to capture, and how

## Before you can submit

| Item | Whose | Why it matters |
|---|---|---|
| App name | Justin | "Little Timer" has been used by at least two other apps ([one](https://apps.apple.com/us/app/timer-for-kids-little-timer/id6683312122), [two](https://apps.apple.com/app/id1496908204)). ASC tells you at once whether "Little Time" is free when you create the app record. |
| Support and privacy URLs | Done | ASC requires both, and App Review opens them. Support: `https://justinmeeds.com/projects/little-time/support`. Privacy: `https://justinmeeds.com/projects/little-time/privacy`. Live since 2026-12-22, and linked from Parent settings. |
| Support email mailbox | Justin | `support@justinmeeds.com`, chosen 2026-12-22. Add it as an alias in Google Admin, or mail to it bounces. |
| Paid Apps agreement, tax and banking | Justin | ASC → Business. Nothing can be sold without it. Shared with Little Look. |
| EU trader status | Justin | Selling makes you a trader, and a trader's address, phone and email show on the EU store page. Use a business address, or leave the EU storefronts off at first. Same choice as Little Look. |
| US state age laws | Check on the day | Texas SB 2420 has been in force since 2026-06-04. The app calls neither the Declared Age Range API nor the Significant Change API. See Apple's [current notes](https://developer.apple.com/news/?id=2ezb6jhj); whatever Little Look does applies here too. |

## App information

| Field | Value |
|---|---|
| Name (30 max) | `Little Time` |
| Subtitle (30 max) | `A calm visual countdown timer` |
| Bundle ID | `com.justinmeeds.littletime` |
| Primary category | Lifestyle |
| Secondary category | Education |
| Made for Kids | No (see "Kids Category" below) |
| Seller | Justin Meeds (an individual account always shows the legal name) |
| Copyright | `2026 Justin Meeds` |
| Export compliance | Already answered in the build: no non-exempt encryption |

## Promotional text (170 max)

```
Five more minutes, in a shape anyone can see. Set it, hand over the phone, and let them start it. One soft chime at the end. No ads, no accounts.
```

## Description (4,000 max)

```
"Five more minutes" means nothing to a two-year-old. A shape getting smaller does.

Little Time is a visual timer that a parent sets up. You choose how long. Your child taps the big shape to begin. Then the shape slowly empties until nothing is left, and one soft chime plays.

TIME THEY CAN SEE
• Clock: a full circle that disappears, slice by slice
• Drain: a vessel that slowly empties
• Moon: a full moon that wanes to dark
You can show the minutes and seconds, or leave the numbers off.

THEY START IT
Hand over the phone and let your child tap the shape. Starting it themselves helps the ending feel less like something being taken away.

WHAT COMES NEXT
Add a picture of what happens after: bath, food, bed, clean up, shoes, car, books or outside. It stays on screen the whole time, so the next thing isn't a surprise.

QUIET ON PURPOSE
No characters, no points, no prizes, no countdown beeps. While a timer runs there is one shape on the screen, and tapping it does nothing. Pause, restart and end stay hidden until a grown-up holds the small bar at the bottom.

IT CHIMES WHEN THE PHONE IS LOCKED
Allow notifications and the chime plays even if the phone locks or you switch to another app. The chime follows your iPhone's silent switch.

PRIVATE
No ads. No accounts. No analytics. Your settings stay on your iPhone.

FREE, WITH ONE THING TO BUY
The free app is a complete timer: the Clock shape, with 1, 2, 3, 5, 10 and 15 minutes, for as long as you like. Full Access is a single payment, not a subscription. It adds the Drain and Moon shapes, the picture of what comes next, and any length from 1 to 60 minutes. The price appears only in Parent Settings, never while a timer is on screen.

Little Time is for iPhone and needs iOS 18 or later.
```

### Wording rule

[Guidelines 2.3.8 and 5.1.4](https://developer.apple.com/app-store/review/guidelines/)
(read 2026-12-22): an app outside the Kids Category "cannot include any terms in
app name, subtitle, icon, screenshots or description that imply the main audience
for the app is children." So this copy speaks to the parent, who picks and sets
the timer. The old subtitle, "Visual timer for small kids", broke the rule. Don't
put "for kids" or "for children" back in any of those fields or in a caption.

## Keywords (100 max)

```
toddler,preschool,transition,routine,bedtime,minutes,clock,autism,adhd,classroom,parent,chime,quiet
```

The words in the name and subtitle are already indexed, so they aren't
repeated. `autism` and `adhd` are there because parents and teachers search
for visual timers that way. The app makes no medical claim, and the
description shouldn't start to.

## What's New (1.0)

```
The first release: a calm timer you can see getting smaller.
```

## In-app purchase

| Field | Value |
|---|---|
| Type | Non-consumable |
| Product ID | `littletime.fullaccess` (must match exactly) |
| Reference name | Little Time Full Access |
| Price | US$4.99, the same as Little Look |
| Display name (30 max) | `Full Access` |
| Description (45 max) | `Every shape, what comes next, any length.` |
| Review screenshot | Parent Settings, showing the Full Access section |

The app reads the price from Apple, so changing it needs no new build.

## App Review notes

```
Little Time is a visual countdown timer that a parent sets and a young child watches. No account or sign-in is needed.

HOW TO USE IT: choose a length on the first screen, tap Ready, then tap the large shape to start. To reach pause, restart and end while a timer runs, press and hold the small bar at the bottom of the screen for one second.

WHERE THE PURCHASE IS: press and hold the words "Little Time" at the top of the first screen for one second. Parent Settings opens, with Unlock Full Access and Restore purchase. There is no purchase button anywhere else.

WHO IT IS FOR: a parent installs the app, chooses the timer and can buy Full Access. The child only taps the shape to start and watches it. The app is in the Lifestyle category, not the Kids Category.

PRIVACY POLICY: Parent Settings, under Privacy.

NOTIFICATIONS: permission is asked the first time Ready is tapped. It is used only for the chime when a timer ends while the phone is locked or another app is open. The timer works the same if permission is refused.
```

## App Privacy

Answer **"No, we do not collect data from this app."** The label then reads
"Data Not Collected". Evidence: there is no network code other than Apple's
StoreKit, no third-party code, and the privacy manifest declares no tracking
and no collected data.

## Age rating

Answer No or None to every content question. Parental Controls: No, because
the app has no control over content or time spent. Expected result: 4+.

## Kids Category: recommended against for 1.0

The person choosing and setting this timer is an adult. The Kids Category would
add a formal parental gate in front of the purchase (holding a word for one
second probably doesn't count), stricter review, and limits that are awkward
to leave later. The ordinary Lifestyle category needs none of that. To change your
mind before 1.0, an adult-only question in front of the Unlock button is a small job.
