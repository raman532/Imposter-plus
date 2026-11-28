# Imposter+

A party word game for big groups. Everyone gets the same secret word except the
imposter(s), who only get a hint. Players give one-word clues, discuss, and vote.

**The twist:** no passing one phone around. The host shows a QR code, every guest
scans it with their own phone, taps their name, and presses and holds to see their
word. No install needed for guests.

## Features
- QR code join, one tap on your own name; names lock once claimed (host can reset)
- Press-and-hold reveal; the imposter's screen looks the same as everyone else's
- Rejoin after a reload or screen lock and see your word again
- Auto imposter count for big groups (1 / 2 / 3 at 3+, 8+, 13+ players), or set it
- Optional category hint for the imposter; the imposter never starts the clue round
- Discussion timer, phone voting with live count, hand votes for players without a phone
- Imposter's last-chance word guess, scoreboard across rounds
- Host can play too; host can show cards on their own screen for players without phones

## Layout
- `web/` – source for the guest page (and a browser version of the host)
- `docs/` – built page served by GitHub Pages (`npm run build` in `web/` writes it)
- `app/` – Expo host app (coming next)

## Develop
```
cd web
npm install
PUBLIC_URL=https://raman532.github.io/imposter-plus/ npm run build
node test/serve.js &      # local signalling server :9000 + static server :8080
npm test                  # host + 4 simulated guest phones, end to end
```
Open http://127.0.0.1:8080/?sig=127.0.0.1:9000 to play against the local servers.

## How phones sync (current prototype)
The host's device is the game server. Guests link to it directly with WebRTC via
the free public PeerJS service. Keep the host screen open during a game.
