import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from './authContext.js';
import { fetchCurrentUser, logout as requestLogout } from '../services/authApi.js';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  const signIn = useCallback(async (nextToken, fallbackUser) => {
    setToken(nextToken);
    try {
      const currentUser = await fetchCurrentUser(nextToken);
      setUser(currentUser?.data ?? currentUser ?? fallbackUser);
    } catch (error) {
      setToken(null);
      setUser(null);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (token) await requestLogout(token);
    setToken(null);
    setUser(null);
  }, [token]);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), signIn, signOut }),
    [token, user, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
