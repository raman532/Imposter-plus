// Imposter+ guest page: opened from the host's QR code. Signs in anonymously,
// lets the guest claim their name, shows their secret on press-and-hold, and takes their vote.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import { getDatabase, ref, onValue, set, runTransaction, onDisconnect, connectDatabaseEmulator } from 'firebase/database';
import { firebaseConfig } from '../../app/src/firebaseConfig';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const code = (params.get('r') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

// ?emu=127.0.0.1 runs against a local Firebase emulator (testing only).
const emu = params.get('emu');
const app = initializeApp(emu ? { apiKey: 'demo-key', projectId: 'demo-imposter', databaseURL: `http://${emu}:9001?ns=demo-imposter` } : firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
if (emu) { connectAuthEmulator(auth, `http://${emu}:9099`, { disableWarnings: true }); connectDatabaseEmulator(db, emu, 9001); }
const R = p => ref(db, `rooms/${code}/${p}`);

const S = { uid: null, meta: undefined, pub: null, players: {}, secret: null, myVote: null, err: null, online: false };
let myPid = null, voteOff = null, presenceFor = null;
window.__S = S; // handy for debugging

// While a finger is down we hold back screen refreshes, so updates don't hide the word.
let holding = false, pending = false;
const render = () => { if (holding) pending = true; else draw(); };

function bindReveal(el) {
  const front = $('.front', el), back = $('.back', el);
  const show = e => {
    e.preventDefault(); holding = true; front.classList.add('hide'); back.classList.remove('hide');
    if (myPid && S.pub) set(R(`seen/${myPid}`), S.pub.roundNo).catch(() => {});
  };
  const hide = () => { front.classList.remove('hide'); back.classList.add('hide'); if (holding) { holding = false; if (pending) { pending = false; draw(); } } };
  el.addEventListener('pointerdown', show);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, hide));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
function revealCard(secret) {
  let inner;
  if (!secret) inner = '<div class="hint">Waiting for your card…</div>';
  else if (secret.imposter) inner = `<div class="sub">Your secret</div><div class="big">You're the imposter 🎭</div><div class="sub">${secret.hint ? 'Category: ' + esc(secret.hint) : 'Blend in. Bluff your clue.'}${secret.fellow && secret.fellow.length ? '<br>Fellow imposter: ' + esc(secret.fellow.join(', ')) : ''}</div>`;
  else inner = `<div class="sub">Your secret word</div><div class="big">${esc(secret.word)}</div><div class="sub">Category: ${esc(secret.category)}</div>`;
  return `<div class="reveal" id="reveal"><div class="front"><div class="big">👆</div><div class="hint">Press &amp; hold to see your word</div><div class="sub">Shield your screen. Let go to hide.</div></div><div class="back hide">${inner}</div></div>`;
}

const roster = () => Object.entries(S.players || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

function updateMine() {
  const mine = roster().find(p => p.uid && p.uid === S.uid);
  const pid = mine ? mine.id : null;
  if (pid === myPid) return;
  myPid = pid;
  if (voteOff) { voteOff(); voteOff = null; S.myVote = null; }
  if (pid) voteOff = onValue(R(`votes/${pid}`), snap => { S.myVote = snap.val(); render(); }, () => {});
  setPresence();
}
function setPresence() {
  if (!myPid || !S.online || presenceFor === myPid) return;
  presenceFor = myPid;
  const r = R(`online/${myPid}`);
  onDisconnect(r).remove().then(() => set(r, true)).catch(() => {});
}

let claiming = false;
async function claim(pid) {
  // A second tap (or a slow network) must not report the guest's own claim as someone else's.
  if (claiming || pid === myPid) return;
  claiming = true; S.err = null; render();
  const prev = myPid;
  try {
    const res = await runTransaction(R(`players/${pid}/uid`), cur => {
      if (cur === S.uid) return undefined; // already ours: nothing to write
      if (cur) return undefined;           // someone else has it
      return S.uid;
    });
    const owner = res.snapshot.val();
    if (owner !== S.uid) S.err = 'That name is already taken. Ask the host to reset it if that is you.';
    else if (prev && prev !== pid) await set(R(`players/${prev}/uid`), null).catch(() => {}); // switching names: free the old one
  } catch {
    const owner = ((S.players || {})[pid] || {}).uid;
    if (owner !== S.uid) S.err = owner ? 'That name is already taken. Ask the host to reset it if that is you.' : "Couldn't save your name. Check your connection and tap it again.";
  } finally {
    claiming = false; render();
  }
}
async function release() { if (myPid) { await set(R(`online/${myPid}`), null).catch(() => {}); await set(R(`players/${myPid}/uid`), null).catch(() => {}); presenceFor = null; } }
async function vote(target) { if (!myPid) return; try { await set(R(`votes/${myPid}`), target); } catch { S.err = 'Voting is closed.'; render(); } }
window.claim = claim; window.release = () => { if (confirm('Not you? Release this name.')) release(); }; window.vote = vote;

function draw() {
  const app = $('#app');
  let html = `<h1>Imposter<span class="dot">+</span></h1><p class="mute">Room <b>${esc(code)}</b> · <span style="color:${S.online ? 'var(--accent2)' : 'var(--bad)'}">● ${S.online ? 'online' : 'connecting'}</span></p>`;
  if (S.err) html += `<div class="banner">${esc(S.err)}</div>`;
  const pub = S.pub;
  if (!code) html += `<div class="card"><p>Scan the QR code on the host's phone, or enter the room code.</p>
    <div class="row"><input id="code" maxlength="5" placeholder="ABCDE" style="text-transform:uppercase;font-size:22px;letter-spacing:4px" autocomplete="off"><button class="primary" style="flex:0" onclick="location.search='?r='+document.getElementById('code').value.trim().toUpperCase()">Join</button></div></div>`;
  else if (S.meta === undefined || !S.uid) html += `<div class="card center"><p>Joining…</p></div>`;
  else if (S.meta === null || !pub) html += `<div class="card center"><p>Can't find room ${esc(code)}.</p><p class="mute small">Check the code, or scan the QR code again.</p></div>`;
  else if (!myPid) {
    html += `<h2>Tap your name</h2>${claiming ? '<p class="mute small">Saving…</p>' : ''}<div class="grid">${roster().map(p => `<button class="name ${p.uid ? 'taken' : ''}" ${p.uid || claiming ? 'disabled' : ''} onclick="claim('${esc(p.id)}')">${esc(p.name)}${p.uid ? '<span class="tag">taken</span>' : ''}</button>`).join('')}</div>
      <p class="mute small">Your name isn't here? Ask the host to add it.</p>`;
  } else {
    const me = S.players[myPid];
    const secret = S.secret && S.secret.pid === myPid ? S.secret : null;
    html += `<div class="row"><p style="font-size:20px">Hi <b>${esc(me.name)}</b> 👋</p><div style="flex:0"><button class="small ghost" onclick="release()">Not me</button></div></div>`;
    if (pub.phase === 'lobby' || ((pub.phase === 'play' || pub.phase === 'vote') && !secret)) {
      html += `<div class="card center"><p>You're in! Waiting for the host to start${pub.phase !== 'lobby' ? ' the next round' : ''}…</p><p class="mute small">${roster().filter(p => p.uid).length} of ${roster().length} players have joined.</p></div>`;
    } else if (pub.phase === 'play') {
      html += `<p class="mute center">Round ${pub.roundNo}</p>${revealCard(secret)}
        <div class="card center"><p><b>${esc(pub.starter)}</b> gives the first clue.</p><p class="mute small">Give one short clue that proves you know the word, without giving it away.</p></div>`;
    } else if (pub.phase === 'vote') {
      html += `<h2>Who's the imposter?</h2><p class="mute small">${S.myVote ? 'Vote saved. You can change it until the host reveals.' : 'Tap a name to vote.'}</p>
        <div class="grid">${roster().filter(p => p.id !== myPid).map(p => `<button class="name ${S.myVote === p.id ? 'sel' : ''}" onclick="vote('${esc(p.id)}')">${esc(p.name)}</button>`).join('')}</div>
        <details style="margin-top:14px"><summary class="mute">Peek at my word again</summary>${revealCard(secret)}</details>`;
    } else if (pub.phase === 'result' && pub.result) {
      const s = pub.result;
      html += `<div class="card center"><p class="mute">The word was</p><div class="code" style="letter-spacing:1px">${esc(s.word)}</div>
        <p style="font-size:18px">${s.imposters.length > 1 ? 'Imposters' : 'Imposter'}: <b style="color:var(--bad)">${esc(s.imposters.join(' & '))}</b></p>
        <p>${s.tie ? 'Tie vote, nobody caught.' : s.caught ? `Caught: <b>${esc(s.caughtName)}</b> 🎉` : s.accused && s.accused.length ? `Voted out: <b>${esc(s.accused[0])}</b> (innocent!)` : 'No votes.'}</p></div>
        ${s.scored ? `<div class="card"><h2 style="margin-top:0">Scores</h2><ul class="list">${(s.scores || []).map(x => `<li><span>${esc(x.name)}</span><b>${x.s}</b></li>`).join('')}</ul></div>` : `<div class="card center"><p class="mute">Waiting for the host to count the points…</p></div>`}`;
    }
  }
  app.innerHTML = html;
  const rv = $('#reveal'); if (rv) bindReveal(rv);
}

let lastPhaseKey = '';
function start() {
  onValue(ref(db, '.info/connected'), snap => { S.online = !!snap.val(); if (!S.online) presenceFor = null; setPresence(); render(); });
  onValue(R('meta'), snap => { S.meta = snap.val(); render(); }, () => { S.meta = null; render(); });
  onValue(R('pub'), snap => {
    S.pub = snap.val();
    const key = S.pub ? S.pub.phase + S.pub.roundNo : '';
    if (key !== lastPhaseKey) { lastPhaseKey = key; S.err = null; if (navigator.vibrate) navigator.vibrate(60); }
    render();
  });
  onValue(R('players'), snap => { S.players = snap.val() || {}; updateMine(); render(); });
  onValue(R(`secrets/${S.uid}`), snap => { S.secret = snap.val(); render(); }, () => {});
}

draw();
if (code) {
  onAuthStateChanged(auth, user => { if (user && !S.uid) { S.uid = user.uid; start(); render(); } });
  signInAnonymously(auth).catch(e => { S.err = 'Could not connect: ' + e.message; render(); });
}
