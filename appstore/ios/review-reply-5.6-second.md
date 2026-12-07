# Second reply to App Review: Guideline 5.6 (build 1.0.0 (7))

Before sending: replace every iPhone 6.9", 6.3", 6.1" and iPad 13" screenshot with the corrected files
(project files > appstore-screenshots), then paste the text below into App Review > Messages > Reply to App Review,
and click Resubmit to App Review. No new build is needed.

---

Hello App Review team,

Thank you for your patience. We believe we found the cause of the concern, and we have fixed it.

Our App Store screenshots were captured from a development build of the app. The development tools draw a round blue "gear" button in the top right corner of every screen. That button is not part of Imposter+ and does not exist in the build we submitted, so the screenshots showed a control that you could not find in the app. That was our mistake, and it was not an attempt to hide anything. We have replaced every screenshot with clean images that show only what is in the app.

To be fully transparent about the app itself:
- Every feature is reachable from the first screen. There are no locked, unlockable, paid, date-gated or region-gated features, no in-app purchases, no ads and no accounts.
- The app uses no remote configuration, no feature flags and no over-the-air code updates. It behaves the same during review as after release, in every country and language.
- There are no secret gestures, debug menus or hidden screens. The only menu is the "⋯" Game menu in the top right corner during a game (Back to lobby, Reset scores, New game).
- Other players join from their own phone's browser by scanning the QR code shown in the lobby (https://raman532.github.io/Imposter-plus/play/?r=ROOMCODE). That page only lets a guest pick their name, press and hold to see their word, and vote.

To play a full round on this one device:
1. Tap "Host a new game", type 3 or more names (one per line) and tap "Save names".
2. Tap "Start round 1".
3. Under "Players without a phone", tap a name and press and hold the card to see that player's word. One player sees "You're the imposter".
4. Tap "Start voting", then under "Votes for players without a phone" record each player's vote.
5. Tap "Reveal the imposter", then "Count the points" (or "Guessed it"/"Missed") to see the scoreboard.

If anything else looks hidden to you, please tell us the specific screen or behavior and we will fix it right away. We would also welcome a phone call if that is easier.

Thank you,
Venkata Tatavarthi
