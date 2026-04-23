import axios, { type AxiosInstance } from 'axios';

/**
 * Augment axios types with our custom `tokenKind` option so all the
 * typed `apiClient.post<T>(url, body, { tokenKind: 'saas' })` sites
 * compile without casts.
 */
declare module 'axios' {
  interface AxiosRequestConfig {
    tokenKind?: 'saas' | 'company' | 'none';
  }
  interface InternalAxiosRequestConfig {
    tokenKind?: 'saas' | 'company' | 'none';
  }
}

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api';

/**
 * Named localStorage keys — used both by the axios interceptor and by the auth
 * stores so a single key rename lands in one place.
 */
export const STORAGE_KEYS = {
  companyToken: 'factory_erp.company_token',
  saasToken: 'factory_erp.saas_token',
  language: 'factory_erp.language',
  selectedBranch: 'factory_erp.selected_branch',
} as const;

type TokenKind = 'saas' | 'company' | 'none';

const resolveToken = (kind: TokenKind | undefined): string | null => {
  if (typeof window === 'undefined' || kind === 'none') return null;
  if (kind === 'saas') return window.localStorage.getItem(STORAGE_KEYS.saasToken);
  if (kind === 'company') return window.localStorage.getItem(STORAGE_KEYS.companyToken);
  // auto — prefer saas in saas console context, else company
  return (
    window.localStorage.getItem(STORAGE_KEYS.saasToken) ??
    window.localStorage.getItem(STORAGE_KEYS.companyToken)
  );
};

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.request.use((config) => {
  const lang =
    typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEYS.language) : null;
  if (lang) {
    config.headers.set('Accept-Language', lang);
  }

  const token = resolveToken(config.tokenKind);
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  const branch =
    typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEYS.selectedBranch) : null;
  if (branch && config.tokenKind !== 'saas') {
    config.headers.set('X-Selected-Branch', branch);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && typeof window !== 'undefined') {
      const kind = (error.config?.tokenKind ?? undefined) as TokenKind | undefined;
      if (kind === 'saas') {
        window.localStorage.removeItem(STORAGE_KEYS.saasToken);
      } else if (kind === 'company') {
        window.localStorage.removeItem(STORAGE_KEYS.companyToken);
      } else {
        // Unknown — clear both to be safe.
        window.localStorage.removeItem(STORAGE_KEYS.saasToken);
        window.localStorage.removeItem(STORAGE_KEYS.companyToken);
      }
    }
    return Promise.reject(error);
  },
);
