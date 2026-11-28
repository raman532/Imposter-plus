// Host-side room actions. The host app is the only writer of game state;
// guests can only claim a name, vote, and mark that they peeked.
import { useEffect, useRef, useState } from 'react';
import { ref, get, set, update, onValue, serverTimestamp } from 'firebase/database';
import { db } from './fb';
import { DEFAULT_SETTINGS, newRound, secretFor, summarize, scoreRound, roomCode, newId } from './shared/game';

const r = (code, path = '') => ref(db, `rooms/${code}${path ? '/' + path : ''}`);
const PARTS = ['meta', 'pub', 'host', 'players', 'secrets', 'votes', 'seen', 'online'];

export async function createRoom(uid, settings = DEFAULT_SETTINGS, names = []) {
  let code;
  for (let i = 0; i < 6; i++) {
    code = roomCode();
    if (!(await get(r(code, 'meta'))).exists()) break;
  }
  await set(r(code, 'meta'), { hostUid: uid, created: serverTimestamp() });
  const players = {};
  names.forEach((name, i) => { players[newId()] = { name, order: i }; });
  await update(r(code), {
    pub: { phase: 'lobby', roundNo: 0, settings },
    host: { scores: {}, usedWords: [], me: null },
    players,
  });
  return code;
}

// Live view of the whole room for the host screen.
export function useRoom(code) {
  const [room, setRoom] = useState(null);
  const acc = useRef({});
  useEffect(() => {
    if (!code) return undefined;
    acc.current = {};
    let loaded = 0;
    const offs = PARTS.map(part => onValue(r(code, part), snap => {
      if (!(part in acc.current)) loaded++;
      acc.current = { ...acc.current, [part]: snap.val() };
      if (loaded >= PARTS.length) setRoom(acc.current);
    }, () => { /* permission errors surface as a missing room */ }));
    return () => offs.forEach(off => off());
  }, [code]);
  return room;
}

export const playerList = room => Object.entries((room && room.players) || {})
  .map(([id, p]) => ({ id, ...p }))
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

export const nameLookup = room => id => ((room.players || {})[id] || {}).name || '?';

export async function setNames(code, room, names) {
  const existing = playerList(room);
  const updates = {};
  const keep = new Set();
  names.forEach((name, i) => {
    const found = existing.find(p => p.name === name);
    if (found) { keep.add(found.id); updates[`players/${found.id}/order`] = i; }
    else updates[`players/${newId()}`] = { name, order: i };
  });
  existing.forEach(p => { if (!keep.has(p.id)) { updates[`players/${p.id}`] = null; updates[`online/${p.id}`] = null; } });
  if (room.host && room.host.me && !keep.has(room.host.me)) updates['host/me'] = null;
  await update(r(code), updates);
}

export const resetClaim = (code, pid) => update(r(code), { [`players/${pid}/uid`]: null, [`online/${pid}`]: null });

export async function setMe(code, room, uid, pid) {
  const updates = { 'host/me': pid || null };
  const prev = room.host && room.host.me;
  if (prev && room.players[prev] && room.players[prev].uid === uid) updates[`players/${prev}/uid`] = null;
  if (pid) updates[`players/${pid}/uid`] = uid;
  await update(r(code), updates);
}

export const saveSettings = (code, settings) => set(r(code, 'pub/settings'), settings);

export async function startRound(code, room) {
  const ids = playerList(room).map(p => p.id);
  const host = room.host || {};
  const { round, usedWords } = newRound(ids, room.pub.settings, host.usedWords || []);
  const nameOf = nameLookup(room);
  const roundNo = (room.pub.roundNo || 0) + 1;
  await update(r(code), {
    'host/round': round,
    'host/usedWords': usedWords,
    'pub/phase': 'play',
    'pub/roundNo': roundNo,
    'pub/starter': nameOf(round.starter),
    'pub/endsAt': null,
    'pub/result': null,
    votes: null,
    seen: null,
    secrets: buildSecrets(room, round, roundNo),
  });
}

// Secrets are grouped by phone (sign-in id), then by player. A phone can only read its own group,
// and one phone may hold several players (people without a phone sharing it).
export function buildSecrets(room, round, roundNo = room.pub.roundNo) {
  if (!round) return null;
  const nameOf = nameLookup(room);
  const out = {};
  playerList(room).forEach(p => {
    if (!p.uid) return;
    const s = secretFor(round, p.id, nameOf, room.pub.settings.hint);
    if (s) (out[p.uid] = out[p.uid] || {})[p.id] = { ...s, round: roundNo };
  });
  return out;
}

export const startTimer = (code, seconds) => set(r(code, 'pub/endsAt'), Date.now() + seconds * 1000);
export const openVote = code => update(r(code), { 'pub/phase': 'vote', votes: null });
export const castVote = (code, voter, target) => set(r(code, `votes/${voter}`), target);
export const markSeen = (code, pid, roundNo) => set(r(code, `seen/${pid}`), roundNo);

export async function revealResult(code, room) {
  const s = summarize(room.host.round, room.votes, nameLookup(room));
  await update(r(code), { 'pub/phase': 'result', 'pub/result': { ...s, scored: false } });
}

export async function finishRound(code, room, guessRight) {
  const round = room.host.round;
  const { scores, crewWin } = scoreRound(room.host.scores, round, room.pub.result.caught, !!guessRight);
  const nameOf = nameLookup(room);
  const board = playerList(room).map(p => ({ name: p.name, s: scores[p.id] || 0 })).sort((a, b) => b.s - a.s);
  await update(r(code), {
    'host/scores': scores,
    'pub/result/scored': true,
    'pub/result/crewWin': crewWin,
    'pub/result/guess': guessRight == null ? null : !!guessRight,
    'pub/result/scores': board,
    'pub/result/winners': crewWin ? 'crew' : round.imps.map(nameOf).join(' & '),
  });
}

export const backToLobby = code => update(r(code), { 'pub/phase': 'lobby', 'pub/result': null, 'host/round': null, secrets: null, votes: null });
export const resetScores = code => set(r(code, 'host/scores'), {});
export const writeSecrets = (code, secrets) => set(r(code, 'secrets'), secrets);
