import { apiClient } from '../../api/client';
import type {
  AuthUser,
  ChangePasswordPayload,
  LoginResponse,
  MeResponse,
  Paginated,
  RefreshResponse,
  StoreUserPayload,
  SwitchBranchResponse,
  UpdateProfilePayload,
  UpdateUserPayload,
  UserListFilters,
} from './types';

interface Envelope<T> {
  data: T;
  success?: boolean;
  message?: string;
}

/**
 * Company-side API calls always ride the `company` token kind — this
 * pins the axios interceptor to the right storage key even if a saas
 * token is also present in localStorage.
 */
const companyRequest = { tokenKind: 'company' as const };

export const authApi = {
  async login(payload: { email: string; password: string; company_id?: string }) {
    const { data } = await apiClient.post<Envelope<LoginResponse>>(
      '/auth/login',
      payload,
      { tokenKind: 'none' },
    );
    return data.data;
  },

  async me() {
    const { data } = await apiClient.get<Envelope<MeResponse>>('/auth/me', companyRequest);
    return data.data;
  },

  async refresh() {
    const { data } = await apiClient.post<Envelope<RefreshResponse>>(
      '/auth/refresh',
      null,
      companyRequest,
    );
    return data.data;
  },

  async updateProfile(payload: UpdateProfilePayload) {
    const { data } = await apiClient.patch<Envelope<AuthUser>>(
      '/auth/me',
      payload,
      companyRequest,
    );
    return data.data;
  },

  async changePassword(payload: ChangePasswordPayload) {
    await apiClient.patch('/auth/me/password', payload, companyRequest);
  },

  async switchBranch(branchId: string | null) {
    const { data } = await apiClient.post<Envelope<SwitchBranchResponse>>(
      '/auth/switch-branch',
      { branch_id: branchId },
      companyRequest,
    );
    return data.data;
  },

  async logout() {
    await apiClient.post('/auth/logout', null, companyRequest);
  },
};

export const usersApi = {
  async list(filters: UserListFilters = {}) {
    const { data } = await apiClient.get<Paginated<AuthUser>>('/users', {
      ...companyRequest,
      params: Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
      ),
    });
    return data;
  },

  async show(id: string) {
    const { data } = await apiClient.get<Envelope<AuthUser>>(
      `/users/${id}`,
      companyRequest,
    );
    return data.data;
  },

  async create(payload: StoreUserPayload) {
    const { data } = await apiClient.post<Envelope<AuthUser>>('/users', payload, companyRequest);
    return data.data;
  },

  async update(id: string, payload: UpdateUserPayload) {
    const { data } = await apiClient.patch<Envelope<AuthUser>>(
      `/users/${id}`,
      payload,
      companyRequest,
    );
    return data.data;
  },

  async deactivate(id: string) {
    await apiClient.delete(`/users/${id}`, companyRequest);
  },
};
