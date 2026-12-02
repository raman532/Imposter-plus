# Reply to App Review: Guideline 5.6 (build 1.0.0 (6))

Paste the text below into App Store Connect > Imposter+ > App Review > Messages > Reply to App Review.

---

Hello App Review team,

Thank you for reviewing Imposter+. We want to make sure nothing about the app looks hidden, so here is a full account of what it does.

Imposter+ has no hidden features. Everything it does is reachable from the first screen: host a game, enter player names, show a join QR code, choose settings (category, number of imposters, discussion timer, category hint), start a round, run the timer, vote, reveal the imposter and keep score. There are no locked, unlockable, paid, date-gated or region-gated features, no in-app purchases, no ads and no accounts. The app does not use remote configuration, feature flags or over-the-air code updates, so it behaves exactly the same during review as after release, in every country and language. There are no secret gestures, debug menus or hidden screens; the only menu is the visible "⋯" Game menu (Back to lobby, Reset scores, New game).

The one part of the game that runs outside the app is the guest page. Other players join by scanning the QR code with their own phone's camera, which opens a web page (https://raman532.github.io/Imposter-plus/play/?r=ROOMCODE) in their browser. That page only lets a guest pick their name, press and hold to see their word, and vote. It is described in the app description and in the App Review notes.

In build 1.0.0 (6) we also removed a developer test setting from the iOS app, so it can only ever connect to our one production server, and restricted the guest page's test hooks to local development.

To try the whole game on a single device:
1. Tap "Host a new game", type 3 or more names (one per line) and tap "Save names".
2. Tap "Start round 1".
3. Under "Players without a phone", tap a name and press and hold the card to see that player's word. One player sees "You're the imposter".
4. Tap "Start voting", then under "Votes for players without a phone" record each player's vote.
5. Tap "Reveal the imposter", then "Count the points" (or "Guessed it"/"Missed") to see the scoreboard.

To see the guest side, open the link under the QR code on any other phone or a desktop browser and tap a name.

We have attached a short screen recording of a full round. If a specific screen or behavior looked hidden to you, please let us know which one and we will address it right away.

Thank you,
Venkata Tatavarthi
