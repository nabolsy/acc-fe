import { apiClient } from '../../api/client';
import type {
  Branch,
  BranchListResponse,
  StoreBranchPayload,
  UpdateBranchPayload,
} from './types';

const companyRequest = { tokenKind: 'company' as const };

interface Envelope<T> {
  data: T;
  success?: boolean;
  message?: string;
}

export const branchApi = {
  async list() {
    const { data } = await apiClient.get<Envelope<BranchListResponse>>(
      '/branches',
      companyRequest,
    );
    return data.data;
  },

  async create(payload: StoreBranchPayload) {
    const { data } = await apiClient.post<Envelope<Branch>>(
      '/branches',
      payload,
      companyRequest,
    );
    return data.data;
  },

  async update(id: string, payload: UpdateBranchPayload) {
    const { data } = await apiClient.patch<Envelope<Branch>>(
      `/branches/${id}`,
      payload,
      companyRequest,
    );
    return data.data;
  },

  async deactivate(id: string) {
    await apiClient.delete(`/branches/${id}`, companyRequest);
  },

  async setMain(id: string) {
    const { data } = await apiClient.patch<Envelope<Branch>>(
      `/branches/${id}/set-main`,
      null,
      companyRequest,
    );
    return data.data;
  },
};
