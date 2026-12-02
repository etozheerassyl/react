/**
 * Authentication Service wrapping Firebase Authentication.
 * Enforces signup email & password complexity rules and normalizes user state.
 */
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase.js';
import { validateLoginForm, validateSignupForm } from '../models/schemas.js';

const AUTH_ERROR_MAP = {
  'auth/invalid-credential': 'Incorrect email or password. Please verify your credentials.',
  'auth/user-not-found': 'No operator account exists with this email address.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/email-already-in-use': 'An operator account with this email is already registered.',
  'auth/weak-password': 'Password does not meet minimum security strength.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many sign-in attempts. Please wait a moment before retrying.',
  'auth/popup-closed-by-user': 'Google sign-in window was closed before completing authentication.',
  'auth/popup-blocked': 'Browser blocked the sign-in popup. Please allow popups for this site.',
  'auth/unauthorized-domain':
    'Current domain is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.',
  'auth/network-request-failed': 'Network error contacting Firebase Auth. Verify connectivity.',
};

export function formatAuthError(error) {
  if (!error) return 'Authentication failed due to an unexpected error.';
  if (error.code && AUTH_ERROR_MAP[error.code]) {
    return AUTH_ERROR_MAP[error.code];
  }
  return error.message || 'Authentication failed. Please try again.';
}

export function normalizeAuthUser(firebaseUser) {
  if (!firebaseUser) return null;
  const providerId = firebaseUser.providerData?.[0]?.providerId || 'password';
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName:
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Command Operator',
    photoURL: firebaseUser.photoURL || null,
    providerId,
    createdAt: firebaseUser.metadata?.creationTime || null,
    lastLoginAt: firebaseUser.metadata?.lastSignInTime || null,
  };
}

function ensureFirebaseConfigured() {
  if (!isFirebaseConfigured || !auth) {
    const err = new Error(
      'Firebase Authentication is not configured. Add VITE_FIREBASE_* keys in .env.local.'
    );
    err.code = 'auth/not-configured';
    throw err;
  }
}

export function observeAuthSession(onChange) {
  if (!isFirebaseConfigured || !auth) {
    onChange(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (fbUser) => {
    onChange(normalizeAuthUser(fbUser));
  });
}

export async function registerOperatorAccount({ displayName, email, password, confirmPassword }) {
  ensureFirebaseConfigured();
  const validation = validateSignupForm({ displayName, email, password, confirmPassword });
  if (!validation.isValid) {
    const firstErr = Object.values(validation.errors)[0];
    throw new Error(firstErr);
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName?.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }

  return normalizeAuthUser({
    ...credential.user,
    displayName: displayName.trim() || credential.user.displayName,
  });
}

export async function loginOperatorWithEmail({ email, password }) {
  ensureFirebaseConfigured();
  const validation = validateLoginForm({ email, password });
  if (!validation.isValid) {
    const firstErr = Object.values(validation.errors)[0];
    throw new Error(firstErr);
  }
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return normalizeAuthUser(credential.user);
}

export async function loginOperatorWithGoogle() {
  ensureFirebaseConfigured();
  const credential = await signInWithPopup(auth, googleProvider);
  return normalizeAuthUser(credential.user);
}

export async function logoutOperatorAccount() {
  if (!isFirebaseConfigured || !auth) return;
  await signOut(auth);
}
