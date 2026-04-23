import { create } from 'zustand';
import { STORAGE_KEYS } from '../api/client';
import { authApi } from '../modules/auth/api';
import type {
  AllowedBranch,
  AuthCompany,
  AuthUser,
  ChangePasswordPayload,
  UpdateProfilePayload,
} from '../modules/auth/types';

interface CompanyAuthState {
  user: AuthUser | null;
  company: AuthCompany | null;
  allowedBranches: AllowedBranch[];
  selectedBranchId: string | null;
  token: string | null;
  status: 'idle' | 'checking' | 'authenticated' | 'anonymous';
  error: string | null;

  login: (email: string, password: string, companyId?: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  switchBranch: (branchId: string | null) => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  changePassword: (payload: ChangePasswordPayload) => Promise<void>;
  clearError: () => void;
}

const CONTEXT_KEY = 'factory_erp.company_context';

const persistToken = (token: string | null) => {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(STORAGE_KEYS.companyToken, token);
  else window.localStorage.removeItem(STORAGE_KEYS.companyToken);
};

const persistSelectedBranch = (branchId: string | null) => {
  if (typeof window === 'undefined') return;
  if (branchId) window.localStorage.setItem(STORAGE_KEYS.selectedBranch, branchId);
  else window.localStorage.removeItem(STORAGE_KEYS.selectedBranch);
};

const readPersistedToken = (): string | null =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEYS.companyToken);

interface CachedContext {
  user: AuthUser;
  company: AuthCompany;
  allowedBranches: AllowedBranch[];
  selectedBranchId: string | null;
}

const persistCachedContext = (payload: CachedContext | null) => {
  if (typeof window === 'undefined') return;
  if (payload) window.localStorage.setItem(CONTEXT_KEY, JSON.stringify(payload));
  else window.localStorage.removeItem(CONTEXT_KEY);
};

const readCachedContext = (): CachedContext | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONTEXT_KEY);
    return raw ? (JSON.parse(raw) as CachedContext) : null;
  } catch {
    return null;
  }
};

export const useCompanyAuthStore = create<CompanyAuthState>((set, get) => ({
  user: null,
  company: null,
  allowedBranches: [],
  selectedBranchId: null,
  token: readPersistedToken(),
  status: 'idle',
  error: null,

  async login(email, password, companyId) {
    set({ status: 'checking', error: null });
    try {
      const res = await authApi.login({ email, password, company_id: companyId });
      persistToken(res.token);
      persistSelectedBranch(res.selected_branch_id);
      persistCachedContext({
        user: res.user,
        company: res.company,
        allowedBranches: res.allowed_branches,
        selectedBranchId: res.selected_branch_id,
      });
      set({
        token: res.token,
        user: res.user,
        company: res.company,
        allowedBranches: res.allowed_branches,
        selectedBranchId: res.selected_branch_id,
        status: 'authenticated',
        error: null,
      });
    } catch (error: unknown) {
      set({ status: 'anonymous', error: extractErrorMessage(error) });
      throw error;
    }
  },

  async logout() {
    try {
      await authApi.logout();
    } catch {
      // token may already be invalid; proceed with local cleanup
    }
    persistToken(null);
    persistSelectedBranch(null);
    persistCachedContext(null);
    set({
      user: null,
      company: null,
      allowedBranches: [],
      selectedBranchId: null,
      token: null,
      status: 'anonymous',
      error: null,
    });
  },

  async hydrate() {
    const token = get().token ?? readPersistedToken();
    if (!token) {
      set({
        status: 'anonymous',
        user: null,
        company: null,
        allowedBranches: [],
        selectedBranchId: null,
        token: null,
      });
      return;
    }
    set({ status: 'checking' });

    // Show cached user immediately so the layout can render while /auth/me
    // refreshes it in the background.
    const cached = readCachedContext();
    if (cached) {
      set({
        user: cached.user,
        company: cached.company,
        allowedBranches: cached.allowedBranches,
        selectedBranchId: cached.selectedBranchId,
      });
    }

    try {
      const me = await authApi.me();
      const {
        selected_branch_id: selectedBranchId,
        allowed_branches: allowedBranches,
        ...rest
      } = me;

      // AuthUser keeps allowed_branches as string[] (the stable id-only form
      // returned by login / createToken flows). /me returns hydrated objects,
      // so translate back to the compact shape before setting on the store.
      const user: AuthUser = {
        ...rest,
        allowed_branches: allowedBranches.map((b) => b.id),
      };

      // Company shape comes from /me only partially — keep cached company
      // if present, otherwise the next login will refresh it.
      const company = cached?.company ?? get().company;

      persistSelectedBranch(selectedBranchId);
      if (company) {
        persistCachedContext({ user, company, allowedBranches, selectedBranchId });
      }

      set({
        user,
        allowedBranches,
        selectedBranchId,
        token,
        status: 'authenticated',
      });
    } catch {
      persistToken(null);
      persistSelectedBranch(null);
      persistCachedContext(null);
      set({
        user: null,
        company: null,
        allowedBranches: [],
        selectedBranchId: null,
        token: null,
        status: 'anonymous',
      });
    }
  },

  async refresh() {
    const res = await authApi.refresh();
    persistToken(res.token);
    set({ token: res.token, user: res.user, selectedBranchId: res.selected_branch_id });
  },

  async switchBranch(branchId) {
    const res = await authApi.switchBranch(branchId);
    persistSelectedBranch(res.selected_branch_id);
    const { company, allowedBranches, user: prevUser } = get();
    const user = res.user ?? prevUser;
    if (user && company) {
      persistCachedContext({
        user,
        company,
        allowedBranches,
        selectedBranchId: res.selected_branch_id,
      });
    }
    set({ selectedBranchId: res.selected_branch_id, user });
  },

  async updateProfile(payload) {
    const user = await authApi.updateProfile(payload);
    const { company, allowedBranches, selectedBranchId } = get();
    if (company) {
      persistCachedContext({ user, company, allowedBranches, selectedBranchId });
    }
    set({ user });
  },

  async changePassword(payload) {
    await authApi.changePassword(payload);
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
