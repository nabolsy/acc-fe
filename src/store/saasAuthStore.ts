import { create } from 'zustand';
import { STORAGE_KEYS } from '../api/client';
import { saasApi } from '../modules/saas-owner/api';
import type { SaasOwnerProfile } from '../modules/saas-owner/types';

interface SaasAuthState {
  owner: SaasOwnerProfile | null;
  token: string | null;
  status: 'idle' | 'checking' | 'authenticated' | 'anonymous';
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  clearError: () => void;
}

const persistToken = (token: string | null) => {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(STORAGE_KEYS.saasToken, token);
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.saasToken);
  }
};

const readPersistedToken = (): string | null =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEYS.saasToken);

export const useSaasAuthStore = create<SaasAuthState>((set, get) => ({
  owner: null,
  token: readPersistedToken(),
  status: 'idle',
  error: null,

  async login(email, password) {
    set({ status: 'checking', error: null });
    try {
      const { token, owner } = await saasApi.auth.login(email, password);
      persistToken(token);
      set({ token, owner, status: 'authenticated', error: null });
    } catch (error: unknown) {
      const message = extractErrorMessage(error);
      set({ status: 'anonymous', error: message });
      throw error;
    }
  },

  async logout() {
    try {
      await saasApi.auth.logout();
    } catch {
      // token may already be invalid; proceed with local cleanup
    }
    persistToken(null);
    set({ owner: null, token: null, status: 'anonymous', error: null });
  },

  async hydrate() {
    const token = get().token ?? readPersistedToken();
    if (!token) {
      set({ status: 'anonymous', owner: null, token: null });
      return;
    }
    set({ status: 'checking' });
    try {
      const owner = await saasApi.auth.me();
      set({ owner, token, status: 'authenticated' });
    } catch {
      persistToken(null);
      set({ owner: null, token: null, status: 'anonymous' });
    }
  },

  clearError() {
    set({ error: null });
  },
}));

const extractErrorMessage = (error: unknown): string => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } }).response;
    if (response?.data?.errors) {
      const first = Object.values(response.data.errors)[0];
      if (Array.isArray(first) && first.length > 0) return first[0];
    }
    if (response?.data?.message) return response.data.message;
  }
  return 'Something went wrong. Please try again.';
};
