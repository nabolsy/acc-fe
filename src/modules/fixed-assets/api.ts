import { apiClient } from '../../api/client';
import type { FixedAsset, StoreFixedAssetPayload } from './types';

const cr = { tokenKind: 'company' as const };
type Env<T> = { data: T };

const clean = (o: object) =>
  Object.fromEntries(
    Object.entries(o as Record<string, unknown>).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null,
    ),
  );

export const fixedAssetApi = {
  async list(filters: Record<string, unknown> = {}) {
    const { data } = await apiClient.get<Env<FixedAsset[]>>('/fixed-assets', {
      ...cr, params: clean(filters),
    });
    return data.data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Env<FixedAsset>>(`/fixed-assets/${id}`, cr);
    return data.data;
  },
  async create(payload: StoreFixedAssetPayload) {
    const { data } = await apiClient.post<Env<FixedAsset>>('/fixed-assets', payload, cr);
    return data.data;
  },
  async update(id: string, payload: Partial<StoreFixedAssetPayload>) {
    const { data } = await apiClient.patch<Env<FixedAsset>>(`/fixed-assets/${id}`, payload, cr);
    return data.data;
  },
  async activate(id: string, payload: { activation_date?: string } = {}) {
    const { data } = await apiClient.patch<Env<FixedAsset>>(`/fixed-assets/${id}/activate`, payload, cr);
    return data.data;
  },
  async dispose(id: string, payload: { disposal_date?: string; proceeds?: number }) {
    const { data } = await apiClient.patch<Env<FixedAsset>>(`/fixed-assets/${id}/dispose`, payload, cr);
    return data.data;
  },
  async postDepreciation(period: string, branchId?: string) {
    const { data } = await apiClient.post<Env<{ posted_count: number; period: string }>>(
      '/fixed-assets/post-monthly-depreciation',
      { period, branch_id: branchId },
      cr,
    );
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/fixed-assets/${id}`, cr);
  },
};
