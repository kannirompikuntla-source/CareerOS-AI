import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Role = 'student' | 'mentor' | 'admin';

export interface CareerPreferences {
  interests: string[];
  workMode: 'remote' | 'hybrid' | 'onsite' | 'any';
  preferredLocations: string;
  minSalary: number | null;
  openToRelocate: boolean;
}

export const DEFAULT_PREFERENCES: CareerPreferences = {
  interests: [],
  workMode: 'any',
  preferredLocations: '',
  minSalary: null,
  openToRelocate: false,
};

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  university: string | null;
  degree: string | null;
  gradYear: number | null;
  targetRole: string | null;
  headline: string | null;
  location: string | null;
  bio: string | null;
  preferences: CareerPreferences;
  role: Role;
  provider: 'manus' | 'google';
  registered: boolean;
  createdAt?: string;
}

export interface AuthConfig {
  googleClientId: string | null;
  googleEnabled: boolean;
  manusEnabled: boolean;
}

export interface RegistrationInput {
  name: string;
  university: string;
  degree: string;
  gradYear: number | null;
  targetRole: string | null;
}

export interface ProfileInput extends RegistrationInput {
  headline: string;
  location: string;
  bio: string;
  preferences: CareerPreferences;
}

interface AuthContextValue {
  /** False when no backend is reachable (e.g. static hosting or tests). */
  enabled: boolean;
  loading: boolean;
  user: AuthUser | null;
  config: AuthConfig | null;
  error: string | null;
  refresh: () => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<AuthUser>;
  register: (input: RegistrationInput) => Promise<AuthUser>;
  updateProfile: (input: ProfileInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  startManusLogin: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  enabled: false,
  loading: false,
  user: null,
  config: null,
  error: null,
  refresh: async () => undefined,
  loginWithGoogle: async () => {
    throw new Error('Authentication is not available.');
  },
  register: async () => {
    throw new Error('Authentication is not available.');
  },
  updateProfile: async () => {
    throw new Error('Authentication is not available.');
  },
  logout: async () => undefined,
  startManusLogin: () => undefined,
  clearError: () => undefined,
});

const readJson = async (response: Response) => {
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${response.status})`);
  }
  return data;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [configData, meData] = await Promise.all([
        fetch('/api/auth/config', { credentials: 'include' }).then(readJson),
        fetch('/api/auth/me', { credentials: 'include' }).then(readJson),
      ]);
      setConfig(configData as unknown as AuthConfig);
      setUser((meData.user as AuthUser | null) ?? null);
    } catch {
      // Static hosting or an offline backend: keep the app usable without login.
      setConfig(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const loginWithGoogle = useCallback(async (credential: string) => {
    setError(null);
    try {
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential }),
      });
      const data = await readJson(response);
      const next = data.user as AuthUser;
      setUser(next);
      return next;
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Google sign-in failed.';
      setError(message);
      throw caught;
    }
  }, []);

  const register = useCallback(async (input: RegistrationInput) => {
    setError(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(input),
      });
      const data = await readJson(response);
      const next = data.user as AuthUser;
      setUser(next);
      return next;
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Registration failed.';
      setError(message);
      throw caught;
    }
  }, []);

  const updateProfile = useCallback(async (input: ProfileInput) => {
    setError(null);
    try {
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(input),
      });
      const data = await readJson(response);
      const next = data.user as AuthUser;
      setUser(next);
      return next;
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Could not save your profile.';
      setError(message);
      throw caught;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      setUser(null);
    }
  }, []);

  const startManusLogin = useCallback(() => {
    window.location.assign('/api/auth/manus/start');
  }, []);

  const enabled = Boolean(config && (config.googleEnabled || config.manusEnabled));

  const value = useMemo<AuthContextValue>(
    () => ({
      enabled,
      loading,
      user,
      config,
      error,
      refresh,
      loginWithGoogle,
      register,
      updateProfile,
      logout,
      startManusLogin,
      clearError: () => setError(null),
    }),
    [enabled, loading, user, config, error, refresh, loginWithGoogle, register, updateProfile, logout, startManusLogin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthContextValue => useContext(AuthContext);
