# App Privacy answers (the "nutrition label")

App Store Connect > your app > App Privacy > Get Started (or Edit).

Based on what the app actually does (see `app/src/fb.js`, `app/src/host.js`, `database.rules.json`):
Firebase Realtime Database and anonymous Firebase Auth, no analytics SDK, no ads, no crash reporting,
no camera/contacts/location.

## Step 1: "Do you or your third-party partners collect data from this app?"
**Yes, we collect data from this app.**

## Step 2: tick these data types (and nothing else)

| Category | Data type | Why it counts |
|---|---|---|
| Identifiers | **User ID** | Firebase anonymous sign-in gives each install a random account ID (stored as `hostUid` in the room) |
| User Content | **Other User Content** | Player names, game words, votes and scores are stored in the Firebase room |

Leave everything else unticked: Contact Info, Health, Financial, Location, Sensitive Info, Contacts,
Browsing/Search History, Purchases, Usage Data, Diagnostics, Device ID, Photos, Audio, Gameplay Content
(Apple's "Gameplay Content" means things like saved games and multiplayer matchmaking tied to a player profile;
"Other User Content" is the closer fit, and either is acceptable).

## Step 3: for each ticked type, answer the same way

| Question | Answer |
|---|---|
| Purposes | **App Functionality** only |
| Is this data linked to the user's identity? | **Yes** |
| Is this data used for tracking? | **No** |

Why "linked: Yes": the anonymous ID is an account identifier, and the room data is stored under it. Apple
never penalises a conservative answer, and you can't easily argue it's unlinked. If you prefer, "No" is
defensible because the ID is random and never tied to a name or email, but "Yes" is the safe choice.

## What the label will show
- Data Linked to You: Identifiers, User Content
- Data Used to Track You: none

## Not needed
- No App Tracking Transparency prompt (nothing is used for tracking).
- No Sign in with Apple (there are no accounts).
