# App Store Connect listing (iOS)

Paste each block into App Store Connect. Character limits are Apple's; every value here fits.

Privacy policy URL: https://raman532.github.io/Imposter-plus/privacy/
Support URL: https://raman532.github.io/Imposter-plus/support/

## App Information (left sidebar > General > App Information)

| Field | Value |
|---|---|
| Name (30) | `Imposter+: Party Word Game` |
| Subtitle (30) | `Spot the imposter with friends` |
| Primary category | Games, subcategories **Word** and **Family** |
| Secondary category | Entertainment |
| Content rights | "No, it does not contain, show, or access third-party content" |
| Age rating | Edit, then answer as in [Age rating](#age-rating) below |

If the name is already taken, try `Imposter+ Word Party Game` or `Imposter+ : Find the Spy`.

## Version page (iOS App > 1.0 Prepare for Submission)

### Promotional text (170)
```
Big group, one secret word, and an imposter hiding in plain sight. Everyone plays on their own phone: guests just scan a QR code, no download needed.
```

### Description (4000)
```
Imposter+ is the party word game built for big groups, with no passing one phone around the room.

Everyone gets the same secret word, except the imposter, who gets only a hint. Take turns giving one-word clues, talk it over, then vote. Can the group catch the imposter before they guess the word?

HOW IT WORKS
• The host opens Imposter+ and types in the players' names.
• Everyone else scans the QR code with their own phone camera. It opens the Imposter+ guest page in their web browser, where they tap their name. Guests don't need to install anything.
• Press and hold to see your word. The imposter's screen looks exactly like everyone else's, so nobody can peek and tell.
• Give clues, discuss with the built-in timer, and vote on your phone (or on the host's phone for players without one).

MADE FOR BIG GROUPS
• Automatic imposter count: 1, 2 or 3 imposters as the group grows, or set it yourself
• Names lock once claimed, and guests can reload the guest page and see their word again
• Live vote count, plus hand votes for anyone without a phone
• No phone? Show a player's card on the host's screen, or let a guest play for a friend on a shared phone
• Optional category hint for the imposter, who never has to start the clue round
• The imposter gets a last chance to guess the word and steal the win
• Scoreboard across rounds, and the host can play too

GREAT FOR
Parties, family game night, classrooms, team building, road trips and holidays.

No accounts, no ads, no tracking.
```

### Keywords (100 bytes, comma separated, no spaces)
```
spy,undercover,group,friends,clue,vote,guess,secret,bluff,deduction,icebreaker,family,qr,mystery,role
```
Words already in the name ("imposter", "party", "word", "game") are left out on purpose, since Apple indexes the name too.

### Other fields
| Field | Value |
|---|---|
| Support URL | `https://raman532.github.io/Imposter-plus/support/` |
| Marketing URL | leave blank |
| Version | `1.0` |
| Copyright | `2026 <your name or seller name>` |
| Build | pick the build that `eas submit` uploaded (it appears after processing, about 10 to 30 minutes) |

### App Review Information
- Sign-in required: **No** (no accounts)
- Notes (paste):
```
Imposter+ is a party game. Everything the app does is visible from its first screen; there are no hidden, locked, unlockable, paid, date-gated or region-gated features, no remote configuration or feature flags, no over-the-air code updates, and no debug menus or secret gestures. No login is needed.

The host uses this app. Other players join from their own phone's browser by scanning the QR code shown in the lobby; that guest page (https://raman532.github.io/Imposter-plus/play/?r=ROOMCODE) only lets a guest pick their name, press and hold to see their word, and vote.

To test the whole game on this one device:
1. Tap "Host a new game".
2. Type 3 or more names (one per line) and tap "Save names". The QR code, player list and settings appear.
3. Tap "Start round 1".
4. Under "Players without a phone", tap a name, then press and hold the card to see that player's word (one player sees "You're the imposter").
5. Optionally start the discussion timer, then tap "Start voting".
6. Under "Votes for players without a phone", tap a player, then who they vote for. Repeat for each player.
7. Tap "Reveal the imposter", then "Guessed it"/"Missed" or "Count the points" to see the scores. "Next round" starts again.
The "⋯" button at the top right is the only menu (Back to lobby, Reset scores, New game).
To see the guest side, open the QR link on any other phone or a desktop browser and tap a name.
```
- Contact: your name, phone and email (only Apple sees these).

## App Privacy (left sidebar > App Privacy)
- Privacy Policy URL: `https://raman532.github.io/Imposter-plus/privacy/`
- Then fill in the data types as described in [app-privacy.md](app-privacy.md).

## Pricing and Availability
Free, all countries (your call).

## Age rating

App Store Connect > App Information > Age Rating > Edit. Apple's current questionnaire has these sections. Answer:

| Section | Question | Answer |
|---|---|---|
| Features | Parental controls | No |
| | Age assurance | No |
| | Unrestricted web access | No (the app opens no web browser) |
| | User-generated content | No (player names are typed by the host and only shown inside that room; there is no public sharing) |
| | Messaging and chat | No |
| | Advertising | No |
| Mature themes | Profanity or crude humor | None |
| | Horror / fear themes | None |
| | Alcohol, tobacco or drug use or references | None |
| Medical or wellness | Medical or treatment information | None |
| | Health or wellness topics | No |
| Sexuality or nudity | All questions | None |
| Violence | Cartoon, realistic, prolonged/graphic violence | None |
| | Guns or other weapons | None |
| Chance-based activities | Simulated gambling | None |
| | Contests | None |
| | Gambling (real money) | No |
| | Loot boxes | No |

Expected result: **4+**. (The word list includes everyday places like "Casino" and "Prison" as words to describe; that is not gambling or violent content.)

If App Store Connect shows the older questionnaire instead, answer "None" to every content row and "No" to unrestricted web access and gambling; the result is still 4+.

Optionally under Age Rating, set "Made for Kids" to **No** (the Kids category has extra rules you don't need).
