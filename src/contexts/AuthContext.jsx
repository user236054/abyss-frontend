import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext.js';
import { fetchCurrentUser, logout as requestLogout } from '../services/authApi.js';
import { ApiError } from '../services/apiClient.js';

const TOKEN_STORAGE_KEY = 'abyss-auth-token';

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [storedToken] = useState(readStoredToken);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(storedToken));

  useEffect(() => {
    let active = true;
    if (!storedToken) {
      return () => {
        active = false;
      };
    }

    fetchCurrentUser(storedToken)
      .then((currentUser) => {
        if (!active) return;
        setToken(storedToken);
        setUser(currentUser?.data ?? currentUser);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {
            console.error('Impossible de supprimer la session expirée du navigateur.');
          }
          setToken(null);
          setUser(null);
          return;
        }
        setToken(storedToken);
        setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storedToken]);

  const signIn = useCallback(async (nextToken, fallbackUser) => {
    try {
      const currentUser = await fetchCurrentUser(nextToken);
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      } catch {
        throw new Error('La session ne peut pas être enregistrée dans le navigateur.');
      }
      setToken(nextToken);
      setUser(currentUser?.data ?? currentUser ?? fallbackUser);
    } catch (error) {
      setToken(null);
      setUser(null);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (token) await requestLogout(token);
    let storageError;
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch (error) {
      storageError = error;
    }
    setToken(null);
    setUser(null);
    if (storageError) throw new Error('Impossible de supprimer la session enregistrée dans le navigateur.');
  }, [token]);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), isLoading, signIn, signOut }),
    [token, user, isLoading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
