import { apiClient } from '../../api/client';
import type {
  Bom,
  ConsumeMaterialsPayload,
  Paginated,
  ProductionOrder,
  StoreBomPayload,
  StoreProductionOrderPayload,
  StoreWorkCenterPayload,
  WorkCenter,
} from './types';

const companyRequest = { tokenKind: 'company' as const };

interface Envelope<T> {
  data: T;
}

const stripEmpty = (filters: object) =>
  Object.fromEntries(
    Object.entries(filters as Record<string, unknown>).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null,
    ),
  );

export const bomApi = {
  async list(filters: { search?: string; product_id?: string; status?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<Bom>>('/bom', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<Bom>>(`/bom/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreBomPayload) {
    const { data } = await apiClient.post<Envelope<Bom>>('/bom', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreBomPayload) {
    const { data } = await apiClient.patch<Envelope<Bom>>(`/bom/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/bom/${id}`, companyRequest);
  },
};

export const workCenterApi = {
  async list() {
    const { data } = await apiClient.get<Envelope<WorkCenter[]>>('/work-centers', companyRequest);
    return data.data;
  },
  async create(payload: StoreWorkCenterPayload) {
    const { data } = await apiClient.post<Envelope<WorkCenter>>('/work-centers', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreWorkCenterPayload) {
    const { data } = await apiClient.patch<Envelope<WorkCenter>>(`/work-centers/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/work-centers/${id}`, companyRequest);
  },
};

export const productionOrderApi = {
  async list(filters: { search?: string; status?: string; product_id?: string; branch_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<ProductionOrder>>('/production-orders', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<ProductionOrder>>(`/production-orders/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreProductionOrderPayload) {
    const { data } = await apiClient.post<Envelope<ProductionOrder>>('/production-orders', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: Partial<StoreProductionOrderPayload>) {
    const { data } = await apiClient.patch<Envelope<ProductionOrder>>(`/production-orders/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/production-orders/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<ProductionOrder>>(`/production-orders/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async start(id: string) {
    const { data } = await apiClient.patch<Envelope<ProductionOrder>>(`/production-orders/${id}/start`, null, companyRequest);
    return data.data;
  },
  async consume(id: string, payload: ConsumeMaterialsPayload) {
    const { data } = await apiClient.patch<Envelope<ProductionOrder>>(`/production-orders/${id}/consume`, payload, companyRequest);
    return data.data;
  },
  async complete(id: string) {
    const { data } = await apiClient.patch<Envelope<ProductionOrder>>(`/production-orders/${id}/complete`, null, companyRequest);
    return data.data;
  },
  async cancel(id: string) {
    const { data } = await apiClient.patch<Envelope<ProductionOrder>>(`/production-orders/${id}/cancel`, null, companyRequest);
    return data.data;
  },
};
