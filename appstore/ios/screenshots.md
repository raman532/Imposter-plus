# Screenshot checklist (iOS)

Upload under the version page > Previews and Screenshots. Each size needs **3 to 10 screenshots**
(1 is the minimum Apple accepts; 3 to 5 is the norm). PNG or JPEG, RGB, no transparency, portrait.

## Required sizes

| Device slot | Required? | Accepted pixel sizes (portrait) | Capture on |
|---|---|---|---|
| **iPhone 6.9"** | Yes | 1320 x 2868, 1290 x 2796 or 1260 x 2736 | iPhone 17 Pro Max / 16 Pro Max / 15 Pro Max simulator |
| iPhone 6.5" | Only if you skip 6.9" | 1284 x 2778 or 1242 x 2688 | iPhone 11 Pro Max / XS Max |
| iPad 13" | No: the app is iPhone-only (`supportsTablet` is `false` in `app/app.json`, from build 8) | 2064 x 2752 or 2048 x 2732 | iPad Pro 13" (M4/M5) simulator |

Smaller iPhone and iPad sizes are scaled down from these automatically, so you don't need them.

**To skip iPad screenshots**, set `"supportsTablet": false` in `app/app.json` and rebuild before submitting
(the app then runs in iPhone mode on iPads). Since the build is already made, it's usually quicker to take the
iPad shots.

## Shot list (same order for iPhone and iPad)

1. **Lobby with QR code** (host app, 6+ names added). Caption: "Everyone joins by scanning a QR code"
2. **Guest name picker** (guest page on a phone, some names claimed). Caption: "Tap your name, no download needed"
3. **Press-and-hold reveal** showing a secret word. Caption: "Hold to see your secret word"
4. **Voting** with a live vote count. Caption: "Vote on your own phone"
5. **Result / scoreboard** ("The imposter was ..."). Caption: "Catch the imposter, keep score"

Shots 2 to 4 are of the guest page. For the iPhone set, capture it in Safari on the same simulator so the size
matches; Apple allows this because it is part of the experience the app provides. The repo already has rough
references in `web/guest-pick.png`, `web/guest-reveal.png`, `web/guest-vote.png`, `web/host-lobby.png`,
`web/host-play.png`, `web/host-result.png`, but they are not the required sizes.

## How to capture
- Simulator: open the right device, run the build (`npx expo run:ios` or install the EAS simulator build),
  then **File > Save Screen** (Cmd+S). The file is already the exact size.
- Real device: side button + volume up. An iPhone 16/17 Pro Max gives 1320 x 2868 directly.
- Use the same fake names in every shot (e.g. Alex, Sam, Priya, Jordan, Mei, Leo) and never real people's names.

## Rules that get screenshots rejected
- **Never capture in Expo Go or a development build.** They draw a round blue gear (developer tools) button in the
  top right corner that does not exist in the App Store build. Apple sees a "settings" button in the screenshots,
  can't find it in the app, and rejects under Guideline 5.6 (features hidden from review). This is what got
  builds 5 and 7 rejected. Capture from the TestFlight/App Store build or an EAS production simulator build.
- Every control in a screenshot must be reachable in the build under review.
- Status bar showing a carrier or low battery is fine but looks messy; Simulator shows a clean one.
- No other app's name or UI (avoid naming other social deduction games in captions).
- No device frames that misrepresent the device, and nothing promising features the app doesn't have.

## Optional
- App preview video: 15 to 30 s, same device slots. Skip for 1.0.
- App icon: comes from the build (`app/assets/icon.png`, 1024 x 1024, no transparency).
