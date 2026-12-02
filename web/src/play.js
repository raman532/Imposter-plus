// Imposter+ guest page: opened from the host's QR code. Signs in anonymously,
// lets the guest claim their name, shows their secret on press-and-hold, and takes their vote.
// One phone can also play for people without a phone (kids, etc.): pass-and-play style.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import { getDatabase, ref, onValue, set, runTransaction, onDisconnect, connectDatabaseEmulator } from 'firebase/database';
import { firebaseConfig } from '../../app/src/firebaseConfig';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const code = (params.get('r') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

// ?emu=127.0.0.1 runs against a local Firebase emulator. Only honoured when the page itself is served
// from localhost (the end-to-end test); the public page always uses the production project.
const isLocal = ['127.0.0.1', 'localhost'].includes(location.hostname);
const emu = isLocal ? params.get('emu') : null;
const app = initializeApp(emu ? { apiKey: 'demo-key', projectId: 'demo-imposter', databaseURL: `http://${emu}:9001?ns=demo-imposter` } : firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
if (emu) { connectAuthEmulator(auth, `http://${emu}:9099`, { disableWarnings: true }); connectDatabaseEmulator(db, emu, 9001); }
const R = p => ref(db, `rooms/${code}/${p}`);

// mine: player ids this phone plays for (first = the phone's owner, the rest share the phone)
const S = { uid: null, meta: undefined, pub: null, players: {}, secrets: {}, votes: {}, mine: [], err: null, online: false, adding: false };
if (isLocal) window.__S = S; // state handle for the local end-to-end test only
const voteOffs = {};
const presence = new Set();

// While a finger is down we hold back screen refreshes, so updates don't hide the word.
let holding = false, pending = false;
const render = () => { if (holding) pending = true; else draw(); };

function bindReveal(el) {
  const front = $('.front', el), back = $('.back', el), pid = el.dataset.pid;
  const show = e => {
    e.preventDefault(); holding = true; front.classList.add('hide'); back.classList.remove('hide');
    if (pid && S.pub) set(R(`seen/${pid}`), S.pub.roundNo).catch(() => {});
  };
  const hide = () => { front.classList.remove('hide'); back.classList.add('hide'); if (holding) { holding = false; if (pending) { pending = false; draw(); } } };
  el.addEventListener('pointerdown', show);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, hide));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
function revealCard(pid, secret, who) {
  let inner;
  if (!secret) inner = '<div class="hint">Waiting for the card…</div>';
  else if (secret.imposter) inner = `<div class="sub">${who ? esc(who) + ', your secret' : 'Your secret'}</div><div class="big">You're the imposter 🎭</div><div class="sub">${secret.hint ? 'Category: ' + esc(secret.hint) : 'Blend in. Bluff your clue.'}${secret.fellow && secret.fellow.length ? '<br>Fellow imposter: ' + esc(secret.fellow.join(', ')) : ''}</div>`;
  else inner = `<div class="sub">${who ? esc(who) + ', your secret word' : 'Your secret word'}</div><div class="big">${esc(secret.word)}</div><div class="sub">Category: ${esc(secret.category)}</div>`;
  const front = who
    ? `<div class="big">👆</div><div class="hint">Pass the phone to <b>${esc(who)}</b></div><div class="sub">${esc(who)}: press &amp; hold to see your word.<br>Let go to hide before passing it back.</div>`
    : `<div class="big">👆</div><div class="hint">Press &amp; hold to see your word</div><div class="sub">Shield your screen. Let go to hide.</div>`;
  return `<div class="reveal" data-pid="${esc(pid)}"><div class="front">${front}</div><div class="back hide">${inner}</div></div>`;
}

const roster = () => Object.entries(S.players || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const nameOf = pid => ((S.players || {})[pid] || {}).name || '?';
const OWNER_KEY = `imposter-plus-owner-${code}`;

function updateMine() {
  const owner = localStorage.getItem(OWNER_KEY);
  const mine = roster().filter(p => p.uid && p.uid === S.uid).map(p => p.id)
    .sort((a, b) => (a === owner ? -1 : b === owner ? 1 : 0));
  S.mine = mine;
  Object.keys(voteOffs).forEach(pid => { if (!mine.includes(pid)) { voteOffs[pid](); delete voteOffs[pid]; delete S.votes[pid]; } });
  // A listener can be refused if it starts a moment before the claim reaches the server; retry then.
  mine.forEach(pid => { if (!voteOffs[pid]) voteOffs[pid] = onValue(R(`votes/${pid}`), snap => { S.votes[pid] = snap.val(); render(); }, () => { delete voteOffs[pid]; setTimeout(updateMine, 1000); }); });
  [...presence].forEach(pid => { if (!mine.includes(pid)) presence.delete(pid); });
  setPresence();
}
function setPresence() {
  if (!S.online) return;
  S.mine.forEach(pid => {
    if (presence.has(pid)) return;
    presence.add(pid);
    const r = R(`online/${pid}`);
    onDisconnect(r).remove().then(() => set(r, true)).catch(() => presence.delete(pid));
  });
}

let claiming = false;
async function claim(pid) {
  // A second tap (or a slow network) must not report the guest's own claim as someone else's.
  if (claiming || S.mine.includes(pid)) return;
  claiming = true; S.err = null; render();
  try {
    const res = await runTransaction(R(`players/${pid}/uid`), cur => {
      if (cur === S.uid) return undefined; // already ours: nothing to write
      if (cur) return undefined;           // someone else has it
      return S.uid;
    });
    if (res.snapshot.val() !== S.uid) S.err = 'That name is already taken. Ask the host to reset it if that is you.';
    else if (!S.mine.length) localStorage.setItem(OWNER_KEY, pid);
  } catch {
    const owner = ((S.players || {})[pid] || {}).uid;
    if (owner !== S.uid) S.err = owner ? 'That name is already taken. Ask the host to reset it if that is you.' : "Couldn't save the name. Check your connection and tap it again.";
  } finally {
    claiming = false; S.adding = false; render();
  }
}
async function releaseOne(pid) {
  presence.delete(pid);
  await set(R(`online/${pid}`), null).catch(() => {});
  await set(R(`players/${pid}/uid`), null).catch(() => {});
}
async function vote(pid, target) { try { await set(R(`votes/${pid}`), target); } catch { S.err = 'Voting is closed.'; render(); } }

window.claim = claim;
window.vote = vote;
window.addMode = on => { S.adding = on; S.err = null; render(); };
window.removeExtra = pid => { if (confirm(`Stop playing for ${nameOf(pid)} on this phone?`)) releaseOne(pid); };
window.release = () => { if (confirm('Not you? This frees the name(s) on this phone.')) { localStorage.removeItem(OWNER_KEY); S.mine.slice().forEach(releaseOne); } };

function nameGrid(onclickFn) {
  return `<div class="grid">${roster().map(p => {
    const taken = !!p.uid;
    return `<button class="name ${taken ? 'taken' : ''}" ${taken || claiming ? 'disabled' : ''} onclick="${onclickFn}('${esc(p.id)}')">${esc(p.name)}${taken ? `<span class="tag">${p.uid === S.uid ? 'this phone' : 'taken'}</span>` : ''}</button>`;
  }).join('')}</div>`;
}

function draw() {
  const app = $('#app');
  let html = `<h1>Imposter<span class="dot">+</span></h1><p class="mute">Room <b>${esc(code)}</b> · <span style="color:${S.online ? 'var(--accent2)' : 'var(--bad)'}">● ${S.online ? 'online' : 'connecting'}</span></p>`;
  if (S.err) html += `<div class="banner">${esc(S.err)}</div>`;
  const pub = S.pub;
  const mine = S.mine;
  const shared = mine.length > 1;
  if (!code) {
    html += `<div class="card"><p>Scan the QR code on the host's phone, or enter the room code.</p>
      <div class="row"><input id="code" maxlength="5" placeholder="ABCDE" style="text-transform:uppercase;font-size:22px;letter-spacing:4px" autocomplete="off"><button class="primary" style="flex:0" onclick="location.search='?r='+document.getElementById('code').value.trim().toUpperCase()">Join</button></div></div>`;
  } else if (S.meta === undefined || !S.uid) html += `<div class="card center"><p>Joining…</p></div>`;
  else if (S.meta === null || !pub) html += `<div class="card center"><p>Can't find room ${esc(code)}.</p><p class="mute small">Check the code, or scan the QR code again.</p></div>`;
  else if (!mine.length) {
    html += `<h2>Tap your name</h2>${claiming ? '<p class="mute small">Saving…</p>' : ''}${nameGrid('claim')}
      <p class="mute small">Your name isn't here? Ask the host to add it.</p>`;
  } else {
    html += `<div class="row"><p style="font-size:20px">Hi <b>${esc(mine.map(nameOf).join(' & '))}</b> 👋</p><div style="flex:0"><button class="small ghost" onclick="release()">Not me</button></div></div>`;
    const secretOf = pid => { const s = (S.secrets || {})[pid]; return s && s.round === pub.roundNo ? s : null; };
    const inRound = (pub.phase === 'play' || pub.phase === 'vote') && mine.some(pid => secretOf(pid));

    if (pub.phase === 'lobby' || ((pub.phase === 'play' || pub.phase === 'vote') && !inRound)) {
      html += `<div class="card center"><p>You're in! Waiting for the host to start${pub.phase !== 'lobby' ? ' the next round' : ''}…</p><p class="mute small">${roster().filter(p => p.uid).length} of ${roster().length} players have joined.</p></div>`;
    } else if (pub.phase === 'play') {
      html += `<p class="mute center">Round ${pub.roundNo}</p>`;
      if (shared) html += `<p class="mute small center">This phone is shared. Each player takes a turn: pass the phone, they hold their own card, let go, and pass it back.</p>`;
      html += mine.map(pid => (shared ? `<h2>${esc(nameOf(pid))}</h2>` : '') + revealCard(pid, secretOf(pid), shared ? nameOf(pid) : null)).join('');
      html += `<div class="card center"><p><b>${esc(pub.starter)}</b> gives the first clue.</p><p class="mute small">Give one short clue that proves you know the word, without giving it away.</p></div>`;
    } else if (pub.phase === 'vote') {
      html += `<h2>Who's the imposter?</h2>`;
      html += mine.map(pid => {
        const v = S.votes[pid];
        return `${shared ? `<p style="margin-top:16px"><b>${esc(nameOf(pid))}</b> votes:</p>` : ''}<p class="mute small">${v ? 'Vote saved. You can change it until the host reveals.' : 'Tap a name to vote.'}</p>
          <div class="grid">${roster().filter(p => p.id !== pid).map(p => `<button class="name ${v === p.id ? 'sel' : ''}" onclick="vote('${esc(pid)}','${esc(p.id)}')">${esc(p.name)}</button>`).join('')}</div>`;
      }).join('');
      html += `<details style="margin-top:14px"><summary class="mute">Peek at ${shared ? 'a' : 'my'} word again</summary>${mine.map(pid => revealCard(pid, secretOf(pid), shared ? nameOf(pid) : null)).join('')}</details>`;
    } else if (pub.phase === 'result' && pub.result) {
      const s = pub.result;
      html += `<div class="card center"><p class="mute">The word was</p><div class="code" style="letter-spacing:1px">${esc(s.word)}</div>
        <p style="font-size:18px">${s.imposters.length > 1 ? 'Imposters' : 'Imposter'}: <b style="color:var(--bad)">${esc(s.imposters.join(' & '))}</b></p>
        <p>${s.tie ? 'Tie vote, nobody caught.' : s.caught ? `Caught: <b>${esc(s.caughtName)}</b> 🎉` : s.accused && s.accused.length ? `Voted out: <b>${esc(s.accused[0])}</b> (innocent!)` : 'No votes.'}</p></div>
        ${s.scored ? `<div class="card"><h2 style="margin-top:0">Scores</h2><ul class="list">${(s.scores || []).map(x => `<li><span>${esc(x.name)}</span><b>${x.s}</b></li>`).join('')}</ul></div>` : `<div class="card center"><p class="mute">Waiting for the host to count the points…</p></div>`}`;
    }

    // Sharing this phone with players who don't have one.
    if (shared) html += `<div class="card"><p class="small mute" style="margin-top:0">Also playing on this phone</p>${mine.slice(1).map(pid => `<div class="row" style="margin:6px 0"><span>${esc(nameOf(pid))}</span><div style="flex:0"><button class="small danger" onclick="removeExtra('${esc(pid)}')">Remove</button></div></div>`).join('')}</div>`;
    if (S.adding) {
      html += `<div class="card"><h2 style="margin-top:0">Who else plays on this phone?</h2><p class="mute small">Pick someone without a phone, like a kid. They'll get their own card and vote here.</p>
        ${claiming ? '<p class="mute small">Saving…</p>' : ''}${nameGrid('claim')}<button class="ghost wide" onclick="addMode(false)">Cancel</button></div>`;
    } else if (pub.phase !== 'result') {
      html += `<button class="ghost wide" onclick="addMode(true)">+ Add a player without a phone</button>`;
    }
  }
  app.innerHTML = html;
  $$('.reveal', app).forEach(bindReveal);
}

let lastPhaseKey = '';
function start() {
  onValue(ref(db, '.info/connected'), snap => { S.online = !!snap.val(); if (!S.online) presence.clear(); setPresence(); render(); });
  onValue(R('meta'), snap => { S.meta = snap.val(); render(); }, () => { S.meta = null; render(); });
  onValue(R('pub'), snap => {
    S.pub = snap.val();
    const key = S.pub ? S.pub.phase + S.pub.roundNo : '';
    if (key !== lastPhaseKey) { lastPhaseKey = key; S.err = null; if (navigator.userActivation && navigator.userActivation.hasBeenActive && navigator.vibrate) navigator.vibrate(60); }
    render();
  });
  onValue(R('players'), snap => { S.players = snap.val() || {}; updateMine(); render(); });
  onValue(R(`secrets/${S.uid}`), snap => { S.secrets = snap.val() || {}; render(); }, () => {});
}

draw();
if (code) {
  onAuthStateChanged(auth, user => { if (user && !S.uid) { S.uid = user.uid; start(); render(); } });
  signInAnonymously(auth).catch(e => { S.err = 'Could not connect: ' + e.message; render(); });
}
