# Google Play Console kit (Android)

Everything to paste into Google Play Console for Imposter+, in the order the console asks for it.
Graphics are in the project files folder under `googleplay/` (icon, feature graphic, phone and tablet screenshots).

Package name: `com.raman532.imposterplus`
Privacy policy URL: https://raman532.github.io/Imposter-plus/privacy/
Support URL: https://raman532.github.io/Imposter-plus/support/

## 0. Before you start: the testing rule for new accounts

If your Play developer account is a **personal** account created after November 2023, Google will not
let you publish to Production until you have run a **closed test with at least 12 testers opted in for
14 days in a row**. Check Dashboard: if it shows "Apply for production access", this applies to you.
Organisation accounts skip this.

Plan for personal accounts:
1. Upload the build to **Testing > Closed testing** (create a track, add an email list of 12+ Gmail
   addresses, send them the opt-in link).
2. Testers must tap the opt-in link, then install from Play. Keep 12+ opted in for 14 days.
3. Dashboard > **Apply for production** (short questionnaire about the test), then wait for approval
   (usually a few days), then promote the build to Production.

## 1. Build and upload

From your local `app/` folder (the one you used for the iOS build, which already has `eas.json`):
```
npx eas-cli@latest build --platform android --profile production
```
This makes an `.aab` (Android App Bundle). EAS creates and stores the Android signing key the first time;
say yes when it asks to generate a keystore.

The very first upload to a new Play app must be done by hand (the API can't create the first release):
- Download the `.aab` from the EAS build page.
- Play Console > your app > Testing > Closed testing (or Internal testing) > Create new release > upload the `.aab`.
- Accept **Play App Signing** when asked.

Later builds can go up with `npx eas-cli@latest submit --platform android` once you add a Google service
account key (EAS docs: "Creating a Google Service Account key").

## 2. Create app (Home > Create app)
| Field | Value |
|---|---|
| App name | `Imposter+: Party Word Game` |
| Default language | English (United States) |
| App or game | Game |
| Free or paid | Free |
| Declarations | tick both (Developer Program Policies, US export laws) |

## 3. Main store listing (Grow users > Store presence > Main store listing)

### App name (30)
```
Imposter+: Party Word Game
```

### Short description (80)
```
Big-group party word game. Guests scan a QR code and play on their own phones.
```

### Full description (4000)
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

### Graphics
| Slot | File (project files > `googleplay/`) |
|---|---|
| App icon 512×512 | `icon-512.png` |
| Feature graphic 1024×500 | `feature-graphic-1024x500.png` |
| Phone screenshots (2 to 8) | `phone-1080x1920/screenshot_1..5.png` |
| 7-inch tablet screenshots | `tablet-1536x2048/screenshot_1..5.png` |
| 10-inch tablet screenshots | same tablet files |

(The iPhone shots are taller than Play's 2:1 limit, so the phone set is the same images centred on a 9:16 canvas.)

## 4. Store settings (Store presence > Store settings)
| Field | Value |
|---|---|
| App category | Game > **Word** |
| Tags | Party, Word, Casual (pick up to 5 that are offered) |
| Email | your contact email (required, shown publicly) |
| Website | `https://raman532.github.io/Imposter-plus/support/` |

## 5. App content (Policy and programs > App content)

### Privacy policy
`https://raman532.github.io/Imposter-plus/privacy/`

### Ads
**No, my app does not contain ads.**

### App access
**All functionality is available without special access.** (No login.)
If it asks for instructions anyway, paste:
```
No login. Start a game, add 3+ names, then open the QR link on another device or a browser and tap a name. You can also start a round and tap a player under "Players without a phone" to show their word on the host screen, so the whole game works from one device.
```

### Content rating (IARC questionnaire)
- Email: yours. Category: **Game** (not "All other app types").
- Violence, fear, sexuality, language, controlled substances, crude humour: **No** to every question.
- Gambling / simulated gambling: **No**.
- "Does the app allow users to interact or exchange content?": **Yes** (players in a room see each
  other's names and votes). Follow-ups: content is not shared publicly; no chat; no sharing of location.
- "Does the app share the user's current physical location?": **No**.
- "Does the app allow users to purchase digital goods?": **No**.
- "Is this a web browser or search engine?": **No**.
- Expected result: **Everyone / PEGI 3 / USK 0** (with a "Users Interact" note).

### Target audience and content
- Target age groups: tick **13–15, 16–17 and 18+**. Don't tick under-13 ages: that puts the app in the
  Families program, which adds extra review rules for no benefit here.
- "Could your store listing unintentionally appeal to children?": **No**.

### Data safety
Same facts as the iOS privacy label (Firebase anonymous sign-in and Realtime Database; no ads, analytics or crash SDKs).

**Overview questions**
| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (Firebase uses HTTPS/TLS) |
| Which of the following methods of account creation does your app support? | **My app does not allow users to create an account** (anonymous sign-in happens in the background, no username or password) |
| Do you provide a way for users to request that their data is deleted? | **Yes** (via the support page / GitHub Issues, as the privacy policy says) |

**Data types: tick only these two**
| Category | Data type |
|---|---|
| Personal info | **User IDs** |
| App activity | **Other user-generated content** |

**For each of the two, answer the same way**
| Question | Answer |
|---|---|
| Collected or shared? | **Collected** only (not shared; Firebase is a service provider acting for you, which Google does not count as sharing) |
| Is this data processed ephemerally? | **No** |
| Is collection required or optional? | **Required** |
| Why is this data collected? | **App functionality** only |

### Government apps, financial features, health, news, COVID-19
Answer **No / None** to each if Play shows them.

### Advertising ID
**No** (the app does not use the advertising ID).

## 6. Countries and release
- Production (or the closed test track) > Countries / regions: add all, or the ones you want.
- Release name: `1.0.0 (1)`. Release notes:
```
First release of Imposter+: the party word game where guests join by scanning a QR code.
```
- Save > Review release > Start rollout. Review usually takes 1 to 7 days for a new app.
