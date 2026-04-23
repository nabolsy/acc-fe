import { apiClient } from '../../api/client';
import type {
  Paginated,
  StockLevel,
  StockTransfer,
  StockTransferFilters,
  StoreStockTransferPayload,
  UpdateStockTransferPayload,
  ValuationSummary,
  Warehouse,
} from './types';

const companyRequest = { tokenKind: 'company' as const };

interface Envelope<T> {
  data: T;
  success?: boolean;
  message?: string;
}

const stripEmpty = (filters: object) =>
  Object.fromEntries(
    Object.entries(filters as Record<string, unknown>).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null,
    ),
  );

export const warehouseApi = {
  async list() {
    const { data } = await apiClient.get<Envelope<Warehouse[]>>('/warehouses', companyRequest);
    return data.data;
  },
  async create(payload: {
    name: string;
    name_ar: string;
    address?: string | null;
    address_ar?: string | null;
    branch_id?: string;
  }) {
    const { data } = await apiClient.post<Envelope<Warehouse>>('/warehouses', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: Partial<{
    name: string;
    name_ar: string;
    address: string | null;
    address_ar: string | null;
    is_active: boolean;
  }>) {
    const { data } = await apiClient.patch<Envelope<Warehouse>>(`/warehouses/${id}`, payload, companyRequest);
    return data.data;
  },
  async deactivate(id: string) {
    await apiClient.delete(`/warehouses/${id}`, companyRequest);
  },
};

export const stockApi = {
  async levels(params: { warehouse_id?: string; product_id?: string; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<StockLevel>>('/stock-levels', {
      ...companyRequest,
      params: stripEmpty(params),
    });
    return data;
  },
  async valuation() {
    const { data } = await apiClient.get<Envelope<ValuationSummary>>(
      '/stock-levels/valuation',
      companyRequest,
    );
    return data.data;
  },
};

export const stockTransferApi = {
  async list(filters: StockTransferFilters = {}) {
    const { data } = await apiClient.get<Paginated<StockTransfer>>('/stock-transfers', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<StockTransfer>>(
      `/stock-transfers/${id}`,
      companyRequest,
    );
    return data.data;
  },
  async create(payload: StoreStockTransferPayload) {
    const { data } = await apiClient.post<Envelope<StockTransfer>>('/stock-transfers', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: UpdateStockTransferPayload) {
    const { data } = await apiClient.patch<Envelope<StockTransfer>>(
      `/stock-transfers/${id}`,
      payload,
      companyRequest,
    );
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/stock-transfers/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<StockTransfer>>(
      `/stock-transfers/${id}/confirm`,
      null,
      companyRequest,
    );
    return data.data;
  },
  async complete(id: string) {
    const { data } = await apiClient.patch<Envelope<StockTransfer>>(
      `/stock-transfers/${id}/complete`,
      null,
      companyRequest,
    );
    return data.data;
  },
  async cancel(id: string) {
    const { data } = await apiClient.patch<Envelope<StockTransfer>>(
      `/stock-transfers/${id}/cancel`,
      null,
      companyRequest,
    );
    return data.data;
  },
};
