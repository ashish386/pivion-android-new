import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {User} from '../types';
import {apiRequest} from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isHydrated: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signup: (name: string, email: string, password: string) => Promise<string | null>;
  logout: () => void;
  /** Verifies the stored token with the server. Logs out only on 401, not on network errors. */
  validateToken: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isHydrated: false,

      login: async (email, password) => {
        try {
          const data = await apiRequest<{token: string; user: User}>(
            '/auth/login',
            {method: 'POST', body: {email, password}, token: null},
          );
          set({user: data.user, token: data.token});
          return null; // null = success
        } catch (err) {
          return err instanceof Error ? err.message : 'Login failed. Please try again.';
        }
      },

      signup: async (name, email, password) => {
        try {
          const data = await apiRequest<{token: string; user: User}>(
            '/auth/signup',
            {method: 'POST', body: {name, email, password}, token: null},
          );
          set({user: data.user, token: data.token});
          return null; // null = success
        } catch (err) {
          return err instanceof Error ? err.message : 'Signup failed. Please try again.';
        }
      },

      logout: () => {
        const {token} = get();
        if (token) {
          apiRequest('/auth/logout', {method: 'POST', token}).catch(() => {});
        }
        set({user: null, token: null});
      },

      validateToken: async () => {
        const {token} = get();
        if (!token) {
          return;
        }
        try {
          const data = await apiRequest<{user: User}>('/auth/me', {token});
          set({user: data.user});
        } catch {
          // Only clear on auth failure (401 already handled by _unauthorizedHandler).
          // Do NOT clear on network errors — user should stay logged in if offline.
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({user: state.user, token: state.token}),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({isHydrated: true});
      },
    },
  ),
);
