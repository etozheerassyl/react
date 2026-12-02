/**
 * Firebase Web SDK Initialization (Authentication + Cloud Firestore).
 * Uses VITE_FIREBASE_* environment variables with persistent browser sessions.
 */
import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  setPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
};

function hasValidEnv(value) {
  return Boolean(value && !value.startsWith('your_'));
}

export const isFirebaseConfigured =
  hasValidEnv(firebaseConfig.apiKey) &&
  hasValidEnv(firebaseConfig.authDomain) &&
  hasValidEnv(firebaseConfig.projectId) &&
  hasValidEnv(firebaseConfig.appId);

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Firebase session persistence fallback:', err);
  });
}

export { app, auth, db, googleProvider };
