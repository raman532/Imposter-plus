// Firebase setup for the host app: anonymous sign-in that survives app restarts,
// so the host keeps control of their room.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import * as fbAuth from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator } from 'firebase/database';
import { firebaseConfig } from './firebaseConfig';

export const isConfigured = !String(firebaseConfig.apiKey).includes('REPLACE_ME');

// Local testing only: the web export used by web/test/fb-e2e.js can point at the Firebase emulator.
// iOS and Android builds always use the production project; there is no switch or remote config.
const emulatorHost = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_FB_EMULATOR : undefined;
const config = emulatorHost
  ? { apiKey: 'demo-key', projectId: 'demo-imposter', databaseURL: `http://${emulatorHost}:9001?ns=demo-imposter` }
  : firebaseConfig;

export const app = initializeApp(config);

function makeAuth() {
  if (Platform.OS !== 'web' && fbAuth.getReactNativePersistence) {
    try { return fbAuth.initializeAuth(app, { persistence: fbAuth.getReactNativePersistence(AsyncStorage) }); } catch { /* already initialised */ }
  }
  return fbAuth.getAuth(app);
}
export const auth = makeAuth();
export const db = getDatabase(app);

if (emulatorHost) {
  fbAuth.connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
  connectDatabaseEmulator(db, emulatorHost, 9001);
}

export function signIn() {
  return new Promise((resolve, reject) => {
    const off = fbAuth.onAuthStateChanged(auth, user => {
      if (user) { off(); resolve(user); }
    });
    if (!auth.currentUser) fbAuth.signInAnonymously(auth).catch(err => { off(); reject(err); });
  });
}
