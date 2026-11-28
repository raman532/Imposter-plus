# Imposter+ backlog

Ideas for the next iteration. Not built yet.

## Hand off host
Let the host pass control of a running game to another player, for example
when the host's phone is dying or they want to play without running the game.

Notes for when we build it:
- The host app picks a player who has joined and offers them the host role.
- That player accepts on their phone. Their phone needs the host app, or a
  host mode on the guest page.
- Move `meta/hostUid` to the new host's sign-in id in a single update, so there
  is never a moment with two hosts or none. Security rules already let only the
  current host change it.
- The new host needs the private round data (`host/` node: word, roles, scores),
  which they can read once they become host.
- The old host becomes a normal player and keeps their name and score.

## Other ideas
- Clean up old rooms automatically (for example after 24 hours).
