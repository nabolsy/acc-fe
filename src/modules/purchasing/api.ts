import { apiClient } from '../../api/client';
import type {
  MatchResult,
  Paginated,
  PurchaseInvoice,
  PurchaseOrder,
  PurchaseReturn,
  ReceivePOPayload,
  StoreInvoicePayload,
  StorePOPayload,
  StoreReturnPayload,
  StoreVendorPayload,
  UpdateInvoicePayload,
  UpdatePOPayload,
  UpdateReturnPayload,
  Vendor,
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

export const vendorApi = {
  async list(filters: { search?: string; status?: string; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<Vendor>>('/vendors', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<Vendor>>(`/vendors/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreVendorPayload) {
    const { data } = await apiClient.post<Envelope<Vendor>>('/vendors', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreVendorPayload) {
    const { data } = await apiClient.patch<Envelope<Vendor>>(`/vendors/${id}`, payload, companyRequest);
    return data.data;
  },
  async deactivate(id: string) {
    await apiClient.delete(`/vendors/${id}`, companyRequest);
  },
};

export const purchaseOrderApi = {
  async list(filters: { search?: string; status?: string; vendor_id?: string; branch_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<PurchaseOrder>>('/purchase-orders', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<PurchaseOrder>>(`/purchase-orders/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StorePOPayload) {
    const { data } = await apiClient.post<Envelope<PurchaseOrder>>('/purchase-orders', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: UpdatePOPayload) {
    const { data } = await apiClient.patch<Envelope<PurchaseOrder>>(`/purchase-orders/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/purchase-orders/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<PurchaseOrder>>(`/purchase-orders/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async cancel(id: string) {
    const { data } = await apiClient.patch<Envelope<PurchaseOrder>>(`/purchase-orders/${id}/cancel`, null, companyRequest);
    return data.data;
  },
  async receive(id: string, payload: ReceivePOPayload) {
    const { data } = await apiClient.patch<Envelope<PurchaseOrder>>(`/purchase-orders/${id}/receive`, payload, companyRequest);
    return data.data;
  },
  async createBill(id: string) {
    const { data } = await apiClient.post<Envelope<PurchaseInvoice>>(`/purchase-orders/${id}/create-bill`, null, companyRequest);
    return data.data;
  },
};

export const purchaseInvoiceApi = {
  async list(filters: { search?: string; status?: string; match_status?: string; vendor_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<PurchaseInvoice>>('/purchase-invoices', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<PurchaseInvoice>>(`/purchase-invoices/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreInvoicePayload) {
    const { data } = await apiClient.post<Envelope<PurchaseInvoice>>('/purchase-invoices', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: UpdateInvoicePayload) {
    const { data } = await apiClient.patch<Envelope<PurchaseInvoice>>(`/purchase-invoices/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/purchase-invoices/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<PurchaseInvoice>>(`/purchase-invoices/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async match(id: string) {
    const { data } = await apiClient.post<Envelope<MatchResult>>(`/purchase-invoices/${id}/match`, null, companyRequest);
    return data.data;
  },
};

export const purchaseReturnApi = {
  async list(filters: { search?: string; status?: string; vendor_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<PurchaseReturn>>('/purchase-returns', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<PurchaseReturn>>(`/purchase-returns/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreReturnPayload) {
    const { data } = await apiClient.post<Envelope<PurchaseReturn>>('/purchase-returns', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: UpdateReturnPayload) {
    const { data } = await apiClient.patch<Envelope<PurchaseReturn>>(`/purchase-returns/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/purchase-returns/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<PurchaseReturn>>(`/purchase-returns/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async complete(id: string) {
    const { data } = await apiClient.patch<Envelope<PurchaseReturn>>(`/purchase-returns/${id}/complete`, null, companyRequest);
    return data.data;
  },
};
