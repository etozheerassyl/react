import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { isFirebaseConfigured } from '../config/firebase.js';
import {
  formatAuthError,
  loginOperatorWithEmail,
  loginOperatorWithGoogle,
  logoutOperatorAccount,
  observeAuthSession,
  registerOperatorAccount,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const unsubscribe = observeAuthSession((nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signup = useCallback(async (payload) => {
    setActionLoading(true);
    setAuthError(null);
    try {
      const createdUser = await registerOperatorAccount(payload);
      setUser(createdUser);
      return createdUser;
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    } finally {
      setActionLoading(false);
    }
  }, []);

  const login = useCallback(async (payload) => {
    setActionLoading(true);
    setAuthError(null);
    try {
      const loggedInUser = await loginOperatorWithEmail(payload);
      setUser(loggedInUser);
      return loggedInUser;
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    } finally {
      setActionLoading(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setActionLoading(true);
    setAuthError(null);
    try {
      const googleUser = await loginOperatorWithGoogle();
      setUser(googleUser);
      return googleUser;
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted);
      throw new Error(formatted);
    } finally {
      setActionLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setActionLoading(true);
    setAuthError(null);
    try {
      await logoutOperatorAccount();
      setUser(null);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setActionLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authLoading,
      actionLoading,
      authError,
      isFirebaseConfigured,
      signup,
      login,
      loginWithGoogle,
      logout,
      clearAuthError,
    }),
    [
      user,
      authLoading,
      actionLoading,
      authError,
      signup,
      login,
      loginWithGoogle,
      logout,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
