# Imposter+ host app (Expo)

The host runs this app; guests join from the QR code in their phone browser
(`docs/play/` in this repo, served by GitHub Pages).

## Try it in Expo Go
```
cd app
npm install
npx expo start
```
Scan the QR code from the terminal with your phone (Camera on iPhone, Expo Go on Android).

## Firebase
- Config lives in `src/firebaseConfig.js`.
- Security rules are in `../database.rules.json`. Paste them into
  Firebase console > Realtime Database > Rules, then Publish.
- Anonymous sign-in must be enabled in Authentication.

## Store builds (EAS)
```
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android   # or ios
npx eas-cli@latest submit --platform android  # or ios
```
Bundle id / package: `com.raman532.imposterplus`.

## Testing locally against the Firebase emulator
Set `EXPO_PUBLIC_FB_EMULATOR=127.0.0.1` and open guest pages with `&emu=127.0.0.1`.
See `../web/test/fb-e2e.js`.
