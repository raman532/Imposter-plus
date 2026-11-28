// Pure game rules for Imposter+, shared by the host app and the guest web page.
import { WORDS } from './words';

export { WORDS };
export const CATEGORIES = Object.keys(WORDS);
export const DEFAULT_SETTINGS = { category: 'Any', imposters: 0, hint: true, timer: 180 };

const rand = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const roomCode = () => Array.from({ length: 5 }, () => CODE_LETTERS[rand(CODE_LETTERS.length)]).join('');
export const newId = () => Math.random().toString(36).slice(2, 8);

// 1 imposter up to 7 players, 2 from 8, 3 from 13.
export const autoImposters = n => (n >= 13 ? 3 : n >= 8 ? 2 : 1);

export function imposterCount(n, setting) {
  const k = +setting || autoImposters(n);
  return Math.max(1, Math.min(k, Math.floor((n - 1) / 2)));
}

// Picks the word and roles for a new round. usedWords is mutated-free: the new list is returned.
export function newRound(playerIds, settings, usedWords = []) {
  if (playerIds.length < 3) throw new Error('Add at least 3 players first.');
  const category = settings.category === 'Any' || !WORDS[settings.category] ? CATEGORIES[rand(CATEGORIES.length)] : settings.category;
  let pool = WORDS[category].filter(w => !usedWords.includes(w));
  if (!pool.length) pool = WORDS[category];
  const word = pool[rand(pool.length)];
  const imps = shuffle(playerIds).slice(0, imposterCount(playerIds.length, settings.imposters));
  const roles = {};
  playerIds.forEach(id => { roles[id] = imps.includes(id) ? 'imp' : 'crew'; });
  // The imposter never opens the clue round, so they hear a few clues first.
  const crew = playerIds.filter(id => !imps.includes(id));
  const used = [...usedWords, word].slice(-150);
  return { round: { category, word, imps, roles, starter: crew[rand(crew.length)] }, usedWords: used };
}

// What one player sees on their card. Imposters get the same layout with a hint instead of the word.
export function secretFor(round, pid, nameOf, hint) {
  if (!round || !round.roles || !(pid in round.roles)) return null;
  if (round.roles[pid] === 'imp') {
    return { imposter: true, hint: hint ? round.category : null, fellow: round.imps.filter(x => x !== pid).map(nameOf) };
  }
  return { imposter: false, word: round.word, category: round.category };
}

export function summarize(round, votes, nameOf) {
  const tally = {};
  Object.values(votes || {}).forEach(t => { tally[t] = (tally[t] || 0) + 1; });
  const max = Math.max(0, ...Object.values(tally));
  const top = max ? Object.keys(tally).filter(id => tally[id] === max) : [];
  const caughtId = top.length === 1 && round.imps.includes(top[0]) ? top[0] : null;
  return {
    word: round.word,
    category: round.category,
    imposters: round.imps.map(nameOf),
    caught: !!caughtId,
    caughtName: caughtId ? nameOf(caughtId) : null,
    tie: top.length > 1,
    accused: top.map(nameOf),
    tally: Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ name: nameOf(id), n, imp: round.imps.includes(id) })),
  };
}

// Crew earns 1 each if they caught an imposter who then missed the word.
// Otherwise every imposter earns 2, or 3 if they also named the word.
export function scoreRound(scores, round, caught, guessRight) {
  const crewWin = caught && !guessRight;
  const next = { ...(scores || {}) };
  Object.keys(round.roles).forEach(id => {
    const imp = round.imps.includes(id);
    next[id] = (next[id] || 0) + (crewWin ? (imp ? 0 : 1) : (imp ? (guessRight ? 3 : 2) : 0));
  });
  return { scores: next, crewWin };
}
