import { apiClient } from '../../api/client';
import type { CompanyProfile, UpdateProfilePayload, UpdateSettingsPayload } from './types';

const companyRequest = { tokenKind: 'company' as const };

interface Envelope<T> {
  data: T;
}

export const companyApi = {
  async profile() {
    const { data } = await apiClient.get<Envelope<CompanyProfile>>(
      '/company/profile',
      companyRequest,
    );
    return data.data;
  },

  async updateProfile(payload: UpdateProfilePayload) {
    const { data } = await apiClient.patch<Envelope<CompanyProfile>>(
      '/company/profile',
      payload,
      companyRequest,
    );
    return data.data;
  },

  async settings() {
    const { data } = await apiClient.get<Envelope<CompanyProfile>>(
      '/company/settings',
      companyRequest,
    );
    return data.data;
  },

  async updateSettings(payload: UpdateSettingsPayload) {
    const { data } = await apiClient.patch<Envelope<CompanyProfile>>(
      '/company/settings',
      payload,
      companyRequest,
    );
    return data.data;
  },
};
