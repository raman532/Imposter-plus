import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import QRCode from 'react-native-qrcode-svg';
import { signIn, isConfigured } from './src/fb';
import { GUEST_URL } from './src/firebaseConfig';
import { CATEGORIES, DEFAULT_SETTINGS, autoImposters, secretFor } from './src/shared/game';
import * as H from './src/host';

const C = { bg: '#14102a', card: '#211a42', card2: '#2c2457', ink: '#f4f0ff', mute: '#a99fd0', accent: '#ffcf4a', teal: '#4ae0c2', bad: '#ff6b8b' };
const STORE = 'imposter-plus-host';
// Network steps fail visibly instead of waiting forever.
const withTimeout = (promise, ms = 15000) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('No connection. Check your internet and try again.')), ms))]);
const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.root}>
        <StatusBar style="light" />
        <Main />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Main() {
  useKeepAwake();
  const [user, setUser] = useState(null);
  const [err, setErr] = useState(null);
  const [saved, setSaved] = useState(null);
  const [code, setCode] = useState(null);
  const [tries, setTries] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(STORE).then(v => setSaved(v ? JSON.parse(v) : {}));
    if (!isConfigured && !process.env.EXPO_PUBLIC_FB_EMULATOR) { setErr('The game server is not available.'); return; }
    withTimeout(signIn()).then(setUser).catch(e => setErr(e.message));
  }, [tries]);

  const remember = patch => { const next = { ...(saved || {}), ...patch }; setSaved(next); AsyncStorage.setItem(STORE, JSON.stringify(next)); };

  if (err) return <View style={s.pad}><Title /><Card><Text style={s.p}>Imposter+ needs an internet connection to start a game.</Text><Text style={[s.small, s.mute]}>{err}</Text></Card>
    <Btn kind="primary" label="Try again" onPress={() => { setErr(null); setTries(t => t + 1); }} /></View>;
  if (!user || !saved) return <View style={[s.pad, s.center]}><ActivityIndicator color={C.accent} /><Text style={[s.p, s.mute]}>Connecting…</Text></View>;
  if (code) return <HostGame code={code} uid={user.uid} remember={remember} saved={saved} onLeave={() => setCode(null)} />;

  const newGame = async () => {
    if (creating) return;
    setCreating(true); setCreateErr(null);
    try {
      const names = (saved.names || '').split('\n').map(x => x.trim()).filter(Boolean);
      const c = await withTimeout(H.createRoom(user.uid, saved.settings || DEFAULT_SETTINGS, names));
      remember({ room: c });
      setCode(c);
    } catch (e) {
      setCreateErr(e.message);
    } finally {
      setCreating(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Title big />
      <Text style={[s.p, s.mute, { fontSize: 18 }]}>The party word game where everyone knows the secret word… except the imposter.</Text>
      <Card>
        <Text style={s.h2}>How it works</Text>
        <Text style={s.p}>1. Add the players and show the QR code.</Text>
        <Text style={s.p}>2. Everyone scans it with their own phone and taps their name. No app needed for guests.</Text>
        <Text style={s.p}>3. Press and hold to see the secret word. The imposter only gets a hint.</Text>
        <Text style={s.p}>4. One clue each, discuss, vote, and catch the imposter.</Text>
      </Card>
      {saved.room ? <Btn kind="primary" label={`Continue game ${saved.room}`} onPress={() => setCode(saved.room)} /> : null}
      <Btn kind={saved.room ? 'plain' : 'primary'} label={creating ? 'Creating the game…' : 'Host a new game'} onPress={newGame} />
      {createErr ? <Text style={[s.p, { color: C.bad }, s.centerText]}>Could not create the game. {createErr}</Text> : null}
    </ScrollView>
  );
}

function HostGame({ code, uid, remember, saved, onLeave }) {
  const room = H.useRoom(code);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 15000); return () => clearTimeout(t); }, [code]);
  const act = fn => async (...a) => { if (busy) return; setBusy(true); tap(); try { await fn(...a); } catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); } };

  // Keep each phone's secret in step when someone joins, leaves, or is reset mid-round.
  const lastSecrets = useRef('');
  useEffect(() => {
    if (!room || !room.host || !room.host.round || room.pub.phase === 'lobby') return;
    const next = H.buildSecrets(room, room.host.round);
    const js = JSON.stringify(next);
    if (js !== JSON.stringify(room.secrets || {}) && js !== lastSecrets.current) { lastSecrets.current = js; H.writeSecrets(code, next); }
  }, [room, code]);

  if (!room) return <View style={[s.pad, s.center]}><ActivityIndicator color={C.accent} /><Text style={[s.p, s.mute]}>Opening room {code}…</Text>
    {slow ? <><Text style={[s.p, s.mute, s.centerText]}>This is taking longer than usual. Check your internet connection.</Text><Btn label="Back" onPress={onLeave} /></> : null}</View>;
  if (!room.meta || room.meta.hostUid !== uid) {
    return <View style={s.pad}><Title /><Card><Text style={s.p}>Room {code} is not available on this phone anymore.</Text></Card>
      <Btn kind="primary" label="Back" onPress={() => { remember({ room: null }); onLeave(); }} /></View>;
  }

  const players = H.playerList(room);
  const phase = room.pub.phase;
  const props = { code, room, players, uid, act, busy, remember, saved };
  const menu = () => Alert.alert('Game menu', `Room ${code}`, [
    { text: 'Back to lobby', onPress: act(() => H.backToLobby(code)) },
    { text: 'Reset scores', onPress: act(() => H.resetScores(code)) },
    { text: 'New game (new QR code)', style: 'destructive', onPress: () => { remember({ room: null }); onLeave(); } },
    { text: 'Close', style: 'cancel' },
  ]);

  return (
    <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <View style={s.rowBetween}>
        <Title />
        <Pressable onPress={menu} style={s.menuBtn} accessibilityLabel="Game menu"><Text style={s.btnText}>⋯</Text></Pressable>
      </View>
      {phase === 'lobby' && <Lobby {...props} />}
      {phase === 'play' && <Play {...props} />}
      {phase === 'vote' && <Vote {...props} />}
      {phase === 'result' && <Result {...props} />}
    </ScrollView>
  );
}

function Lobby({ code, room, players, uid, act, remember }) {
  const [names, setNames] = useState(players.map(p => p.name).join('\n'));
  const settings = room.pub.settings || DEFAULT_SETTINGS;
  const saveNames = act(async () => {
    const list = [...new Set(names.split('\n').map(x => x.trim().slice(0, 24)).filter(Boolean))];
    await H.setNames(code, room, list);
    remember({ names: list.join('\n') });
  });
  const set = patch => { const next = { ...settings, ...patch }; H.saveSettings(code, next); remember({ settings: next }); };
  return (
    <>
      <Card>
        <Text style={s.h2}>1 · Who's playing?</Text>
        <Text style={[s.small, s.mute]}>One name per line. Saved for next time.</Text>
        <TextInput style={[s.input, { minHeight: 130 }]} multiline value={names} onChangeText={setNames} placeholder={'Asha\nBen\nChitra'} placeholderTextColor="#6b6390" />
        <Btn label="Save names" onPress={saveNames} />
      </Card>
      {players.length > 0 && <JoinCard code={code} room={room} players={players} uid={uid} act={act} />}
      {players.length > 0 && (
        <Card>
          <Text style={s.h2}>3 · Settings</Text>
          <Text style={s.label}>Category</Text>
          <Chips options={['Any', ...CATEGORIES]} value={settings.category} onChange={v => set({ category: v })} />
          <Text style={s.label}>Imposters</Text>
          <Chips options={[0, 1, 2, 3, 4]} labels={[`Auto (${autoImposters(players.length)})`, '1', '2', '3', '4']} value={settings.imposters} onChange={v => set({ imposters: v })} />
          <Text style={s.label}>Discussion timer</Text>
          <Chips options={[60, 120, 180, 300, 420]} labels={['1 min', '2 min', '3 min', '5 min', '7 min']} value={settings.timer} onChange={v => set({ timer: v })} />
          <View style={[s.rowBetween, { marginTop: 14 }]}>
            <Text style={[s.p, { flex: 1 }]}>Tell the imposter the category</Text>
            <Switch value={!!settings.hint} onValueChange={v => set({ hint: v })} trackColor={{ true: C.teal }} />
          </View>
        </Card>
      )}
      {players.length > 0 && <Btn kind="primary" big label={`Start round ${(room.pub.roundNo || 0) + 1}`} onPress={act(() => H.startRound(code, room))} />}
      <Text style={[s.small, s.mute, s.centerText]}>Players without a phone can still play: tap their name during the round to show their word on this screen.</Text>
    </>
  );
}

function JoinCard({ code, room, players, uid, act, collapsible }) {
  const [open, setOpen] = useState(!collapsible);
  const url = `${GUEST_URL}?r=${code}`;
  const me = room.host && room.host.me;
  const joined = players.filter(p => p.uid).length;
  return (
    <Card>
      <Pressable onPress={() => collapsible && setOpen(!open)}>
        <Text style={s.h2}>{collapsible ? `${open ? '▾' : '▸'} Join QR & players (${joined}/${players.length})` : '2 · Scan to join'}</Text>
      </Pressable>
      {open && (
        <>
          <View style={s.qr}><QRCode value={url} size={240} /></View>
          <Text style={[s.p, s.centerText]}>Scan with the phone camera, then tap your name.</Text>
          <Text style={s.code}>{code}</Text>
          <Text style={[s.small, s.mute, s.centerText]}>{url}</Text>
          <Text style={[s.h2, { marginTop: 16 }]}>Players · {joined}/{players.length} joined</Text>
          <View style={s.grid}>
            {players.map(p => {
              const isMe = me === p.id;
              const online = room.online && room.online[p.id];
              return (
                <View key={p.id} style={[s.name, isMe && { borderColor: C.accent }]}>
                  <Text style={s.nameText}>{p.name}</Text>
                  <Text style={[s.tag, p.uid && { color: C.teal }]}>{isMe ? 'host (you)' : p.uid ? (players.some(o => o.id !== p.id && o.uid === p.uid) ? 'shared phone ✓' : online ? 'joined ✓' : 'joined · offline') : 'no phone yet'}</Text>
                  {p.uid && !isMe ? <Pressable onPress={act(() => H.resetClaim(code, p.id))} style={s.reset}><Text style={{ color: C.bad, fontSize: 12, fontWeight: '600' }}>Reset</Text></Pressable> : null}
                </View>
              );
            })}
          </View>
          <Text style={[s.small, s.mute]}>Someone tapped the wrong name? Hit Reset and they can pick again.</Text>
          <Text style={[s.small, s.mute]}>No phone? Show their card on this phone during the round, and record their vote here.</Text>
          <Text style={s.label}>I'm playing too, as:</Text>
          <Chips options={['', ...players.map(p => p.id)]} labels={['Not playing', ...players.map(p => p.name)]} value={me || ''}
            disabled={id => id && players.find(p => p.id === id).uid && players.find(p => p.id === id).uid !== uid}
            onChange={act(id => H.setMe(code, room, uid, id))} />
        </>
      )}
    </Card>
  );
}

function Play({ code, room, players, uid, act }) {
  const pub = room.pub;
  const round = room.host.round;
  const me = room.host.me;
  const nameOf = H.nameLookup(room);
  const seen = room.seen || {};
  const seenN = Object.values(seen).filter(v => v === pub.roundNo).length;
  const [shown, setShown] = useState(null);
  return (
    <>
      <Card style={s.centerBox}>
        <Text style={[s.p, s.mute]}>Round {pub.roundNo}</Text>
        <Text style={[s.p, s.centerText, { fontSize: 20 }]}><Text style={{ fontWeight: '800' }}>{pub.starter}</Text> gives the first clue, then go around the circle.</Text>
        <Text style={[s.small, s.mute]}>{seenN} of {players.length} have peeked at their word</Text>
      </Card>
      {me ? <Card><Text style={[s.small, s.mute]}>Your card, host ({nameOf(me)})</Text>
        <Reveal secret={secretFor(round, me, nameOf, pub.settings.hint)} onSeen={() => H.markSeen(code, me, pub.roundNo)} /></Card> : null}
      <Card>
        <Timer endsAt={pub.endsAt} total={pub.settings.timer} />
        {!pub.endsAt && <Btn label={`Start ${Math.round(pub.settings.timer / 60)}-min discussion timer`} onPress={act(() => H.startTimer(code, pub.settings.timer))} />}
        <Btn kind="teal" label="Start voting" onPress={act(() => H.openVote(code))} />
      </Card>
      <Text style={s.h2}>Players without a phone</Text>
      <Text style={[s.small, s.mute]}>Tap a name, pass the phone, they hold to see their word, then hide it.</Text>
      <View style={s.grid}>
        {players.map(p => (
          <Pressable key={p.id} style={s.name} onPress={() => { tap(); setShown(p.id); }}>
            <Text style={s.nameText}>{p.name}</Text>
            <Text style={[s.tag, p.uid && { color: C.teal }]}>{p.uid ? 'on phone' : seen[p.id] === pub.roundNo ? 'seen' : 'tap to show'}</Text>
          </Pressable>
        ))}
      </View>
      {shown && (
        <Card style={{ borderColor: C.accent, borderWidth: 2 }}>
          <Text style={[s.p, s.centerText]}>Hand the phone to <Text style={{ fontWeight: '800' }}>{nameOf(shown)}</Text></Text>
          <Reveal secret={secretFor(round, shown, nameOf, pub.settings.hint)} onSeen={() => H.markSeen(code, shown, pub.roundNo)} />
          <Btn kind="primary" label="Done, hide it" onPress={() => setShown(null)} />
        </Card>
      )}
      <JoinCard code={code} room={room} players={players} uid={uid} act={act} collapsible />
    </>
  );
}

function Vote({ code, room, players, act }) {
  const votes = room.votes || {};
  const me = room.host.me;
  const phones = players.filter(p => p.uid && p.id !== me).length;
  const phoneVotes = Object.keys(votes).filter(id => { const p = room.players[id]; return p && p.uid && id !== me; }).length;
  const [voter, setVoter] = useState(null);
  const noPhone = players.filter(p => !p.uid);
  return (
    <>
      <Card style={s.centerBox}>
        <Text style={s.h2}>Voting 🗳️</Text>
        <Text style={[s.p, s.centerText]}>Everyone votes on their own phone for who they think the imposter is.</Text>
        <Text style={{ color: C.ink, fontSize: 30, fontWeight: '800', marginTop: 6 }}>{phoneVotes} <Text style={[s.mute, { fontSize: 16 }]}>of {phones} players on phones voted</Text></Text>
      </Card>
      {me ? (
        <Card>
          <Text style={[s.small, s.mute]}>Your vote, host</Text>
          <View style={s.grid}>{players.filter(p => p.id !== me).map(p => (
            <Pressable key={p.id} style={[s.name, votes[me] === p.id && s.sel]} onPress={act(() => H.castVote(code, me, p.id))}><Text style={s.nameText}>{p.name}</Text></Pressable>
          ))}</View>
        </Card>
      ) : null}
      {noPhone.length > 0 && (
        <Card>
          <Text style={s.h2}>Votes for players without a phone</Text>
          <Text style={[s.small, s.mute]}>Pass the phone: tap their name, then who they vote for.</Text>
          <Chips options={noPhone.map(p => p.id)} labels={noPhone.map(p => p.name + (votes[p.id] ? ' ✓' : ''))} value={voter} onChange={setVoter} />
          {voter && <View style={[s.grid, { marginTop: 10 }]}>{players.filter(p => p.id !== voter).map(p => (
            <Pressable key={p.id} style={[s.name, votes[voter] === p.id && s.sel]} onPress={act(async () => { await H.castVote(code, voter, p.id); setVoter(null); })}><Text style={s.nameText}>{p.name}</Text></Pressable>
          ))}</View>}
        </Card>
      )}
      <Btn kind="primary" big label="Reveal the imposter" onPress={act(() => H.revealResult(code, room))} />
    </>
  );
}

function Result({ code, room, act }) {
  const res = room.pub.result;
  if (!res) return null;
  const maxN = Math.max(1, ...(res.tally || []).map(t => t.n));
  const many = (res.imposters || []).length > 1;
  return (
    <>
      <Card style={s.centerBox}>
        <Text style={[s.p, s.mute]}>The secret word was</Text>
        <Text style={[s.code, { letterSpacing: 1 }]}>{res.word}</Text>
        <Text style={[s.p, s.centerText, { fontSize: 20, marginTop: 10 }]}>{many ? 'The imposters were ' : 'The imposter was '}<Text style={{ color: C.bad, fontWeight: '800' }}>{(res.imposters || []).join(' & ')}</Text></Text>
        <Text style={[s.p, s.centerText]}>{res.tie ? 'The vote was a tie, so nobody was caught.' : res.caught ? `The group caught ${res.caughtName}! 🎉` : res.accused && res.accused.length ? `The group voted out ${res.accused[0]}, who was innocent. 😬` : 'No votes were cast.'}</Text>
      </Card>
      <Card>
        <Text style={s.h2}>Votes</Text>
        {(res.tally || []).map(t => (
          <View key={t.name} style={s.tallyRow}>
            <Text style={[s.p, { width: 110 }]} numberOfLines={1}>{t.name}{t.imp ? ' 🎭' : ''}</Text>
            <View style={{ flex: 1 }}><View style={[s.bar, { width: `${(t.n / maxN) * 100}%` }]} /></View>
            <Text style={[s.p, { width: 28, textAlign: 'right' }]}>{t.n}</Text>
          </View>
        ))}
        {!(res.tally || []).length && <Text style={[s.p, s.mute]}>No votes</Text>}
      </Card>
      {!res.scored ? (
        res.caught ? (
          <Card style={s.centerBox}>
            <Text style={[s.p, s.centerText]}><Text style={{ fontWeight: '800' }}>{res.caughtName}</Text>, last chance: say the secret word out loud!</Text>
            <View style={s.row}>
              <View style={{ flex: 1 }}><Btn kind="teal" label="Guessed it" onPress={act(() => H.finishRound(code, room, true))} /></View>
              <View style={{ flex: 1 }}><Btn kind="danger" label="Missed" onPress={act(() => H.finishRound(code, room, false))} /></View>
            </View>
          </Card>
        ) : <Btn kind="teal" label="Count the points" onPress={act(() => H.finishRound(code, room, null))} />
      ) : (
        <>
          <Card>
            <Text style={s.h2}>{res.crewWin ? 'Crew wins this round' : `${res.winners} ${many ? 'win' : 'wins'} this round`}</Text>
            {(res.scores || []).map(x => <View key={x.name} style={s.listRow}><Text style={s.p}>{x.name}</Text><Text style={[s.p, { fontWeight: '800' }]}>{x.s}</Text></View>)}
          </Card>
          <Btn kind="primary" big label="Next round" onPress={act(() => H.startRound(code, room))} />
          <Btn kind="ghost" label="Back to lobby (edit players)" onPress={act(() => H.backToLobby(code))} />
        </>
      )}
    </>
  );
}

// Word shows only while a finger is down. Everyone's card looks the same.
function Reveal({ secret, onSeen }) {
  const [down, setDown] = useState(false);
  const seen = useRef(false);
  const press = () => { setDown(true); tap(); if (!seen.current) { seen.current = true; onSeen && onSeen(); } };
  return (
    <Pressable onPressIn={press} onPressOut={() => setDown(false)} style={s.reveal}>
      {!down ? (
        <><Text style={s.revealBig}>👆</Text><Text style={s.revealHint}>Press & hold to see the word</Text><Text style={s.revealSub}>Shield the screen. Let go to hide.</Text></>
      ) : !secret ? <Text style={s.revealHint}>No card this round</Text>
        : secret.imposter ? (
          <><Text style={s.revealSub}>Your secret</Text><Text style={s.revealBig}>You're the imposter 🎭</Text>
            <Text style={s.revealSub}>{secret.hint ? `Category: ${secret.hint}` : 'Blend in. Bluff your clue.'}{secret.fellow && secret.fellow.length ? `\nFellow imposter: ${secret.fellow.join(', ')}` : ''}</Text></>
        ) : (
          <><Text style={s.revealSub}>Your secret word</Text><Text style={s.revealBig}>{secret.word}</Text><Text style={s.revealSub}>Category: {secret.category}</Text></>
        )}
    </Pressable>
  );
}

function Timer({ endsAt, total }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!endsAt) return undefined; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, [endsAt]);
  const left = endsAt ? Math.max(0, Math.round((endsAt - now) / 1000)) : total;
  const done = endsAt && !left;
  useEffect(() => { if (done && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); }, [done]);
  return <Text style={s.timer}>{done ? "Time's up!" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</Text>;
}

// ---------- small building blocks ----------
function Title({ big }) {
  return <Text style={[s.title, big && { fontSize: 46, marginTop: 24 }]}>Imposter<Text style={{ color: C.accent }}>+</Text></Text>;
}
function Card({ children, style }) { return <View style={[s.card, style]}>{children}</View>; }
function Btn({ label, onPress, kind = 'plain', big }) {
  const bg = { primary: C.accent, teal: C.teal, plain: C.card2, ghost: 'transparent', danger: 'transparent' }[kind];
  const fg = { primary: '#251a00', teal: '#002a22' }[kind] || (kind === 'danger' ? C.bad : C.ink);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: pressed ? 0.75 : 1 }, (kind === 'ghost' || kind === 'danger') && { borderWidth: 1.5, borderColor: kind === 'danger' ? '#ff6b8b55' : '#ffffff2a' }, big && { paddingVertical: 18 }]}>
      <Text style={[s.btnText, { color: fg }, big && { fontSize: 18 }]}>{label}</Text>
    </Pressable>
  );
}
function Chips({ options, labels, value, onChange, disabled }) {
  return (
    <View style={s.chips}>
      {options.map((o, i) => {
        const off = disabled && disabled(o);
        return (
          <Pressable key={String(o)} disabled={!!off} onPress={() => { tap(); onChange(o); }} style={[s.chip, value === o && s.chipOn, off && { opacity: 0.35 }]}>
            <Text style={[s.chipText, value === o && { color: '#251a00' }]}>{labels ? labels[i] : String(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 16, paddingBottom: 60, maxWidth: 600, width: '100%', alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerBox: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  title: { color: C.ink, fontSize: 32, fontWeight: '800', marginVertical: 6 },
  h2: { color: C.ink, fontSize: 19, fontWeight: '700', marginBottom: 8 },
  p: { color: C.ink, fontSize: 16, lineHeight: 22, marginVertical: 3 },
  small: { fontSize: 13, lineHeight: 18, marginVertical: 3 },
  mute: { color: C.mute },
  label: { color: C.mute, fontSize: 14, marginTop: 14, marginBottom: 6 },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginVertical: 8 },
  input: { backgroundColor: '#0f0c22', color: C.ink, borderColor: '#ffffff22', borderWidth: 1.5, borderRadius: 12, padding: 12, fontSize: 16, textAlignVertical: 'top', marginTop: 8 },
  btn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, marginTop: 10, alignItems: 'center' },
  btnText: { color: C.ink, fontSize: 16, fontWeight: '700' },
  menuBtn: { borderWidth: 1.5, borderColor: '#ffffff2a', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  row: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 6 },
  name: { backgroundColor: C.card2, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center', borderWidth: 2, borderColor: 'transparent', minWidth: '30%', flexGrow: 1 },
  nameText: { color: C.ink, fontWeight: '700', fontSize: 15 },
  tag: { color: C.mute, fontSize: 11, marginTop: 3 },
  sel: { borderColor: C.bad, backgroundColor: '#4a1f3c' },
  reset: { marginTop: 6, borderWidth: 1, borderColor: '#ff6b8b55', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  qr: { backgroundColor: '#fff', borderRadius: 16, padding: 14, alignItems: 'center', marginVertical: 6 },
  code: { color: C.accent, fontSize: 30, fontWeight: '800', letterSpacing: 6, textAlign: 'center', marginVertical: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: C.card2, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  chipOn: { backgroundColor: C.accent },
  chipText: { color: C.ink, fontWeight: '600', fontSize: 14 },
  reveal: { backgroundColor: '#2e3a7a', borderRadius: 24, minHeight: 230, alignItems: 'center', justifyContent: 'center', padding: 20, marginVertical: 10 },
  revealBig: { color: '#fff', fontSize: 36, fontWeight: '800', textAlign: 'center', marginVertical: 6 },
  revealHint: { color: '#ffffffdd', fontSize: 18, textAlign: 'center' },
  revealSub: { color: '#ffffffbb', fontSize: 15, textAlign: 'center' },
  timer: { color: C.ink, fontSize: 48, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  tallyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  bar: { height: 10, borderRadius: 6, backgroundColor: C.teal },
  listRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#ffffff12' },
});
