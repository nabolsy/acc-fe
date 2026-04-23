import { apiClient } from '../../api/client';
import type {
  Customer,
  DeliverPayload,
  Paginated,
  Quotation,
  SalesInvoice,
  SalesOrder,
  SalesReturn,
  StoreCustomerPayload,
  StoreQuotationPayload,
  StoreSalesOrderPayload,
  StoreSalesReturnPayload,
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

export const customerApi = {
  async list(filters: { search?: string; status?: string; per_page?: number; page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<Customer>>('/customers', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<Customer>>(`/customers/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreCustomerPayload) {
    const { data } = await apiClient.post<Envelope<Customer>>('/customers', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreCustomerPayload) {
    const { data } = await apiClient.patch<Envelope<Customer>>(`/customers/${id}`, payload, companyRequest);
    return data.data;
  },
  async deactivate(id: string) {
    await apiClient.delete(`/customers/${id}`, companyRequest);
  },
};

export const quotationApi = {
  async list(filters: { search?: string; status?: string; customer_id?: string; branch_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<Quotation>>('/quotations', {
      ...companyRequest, params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<Quotation>>(`/quotations/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreQuotationPayload) {
    const { data } = await apiClient.post<Envelope<Quotation>>('/quotations', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreQuotationPayload) {
    const { data } = await apiClient.patch<Envelope<Quotation>>(`/quotations/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/quotations/${id}`, companyRequest);
  },
  async send(id: string) {
    const { data } = await apiClient.patch<Envelope<Quotation>>(`/quotations/${id}/send`, null, companyRequest);
    return data.data;
  },
  async accept(id: string) {
    const { data } = await apiClient.patch<Envelope<Quotation>>(`/quotations/${id}/accept`, null, companyRequest);
    return data.data;
  },
  async reject(id: string) {
    const { data } = await apiClient.patch<Envelope<Quotation>>(`/quotations/${id}/reject`, null, companyRequest);
    return data.data;
  },
  async convertToOrder(id: string) {
    const { data } = await apiClient.post<Envelope<SalesOrder>>(`/quotations/${id}/convert-to-order`, {}, companyRequest);
    return data.data;
  },
};

export const salesOrderApi = {
  async list(filters: { search?: string; status?: string; customer_id?: string; branch_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<SalesOrder>>('/sales-orders', {
      ...companyRequest, params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<SalesOrder>>(`/sales-orders/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreSalesOrderPayload) {
    const { data } = await apiClient.post<Envelope<SalesOrder>>('/sales-orders', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreSalesOrderPayload) {
    const { data } = await apiClient.patch<Envelope<SalesOrder>>(`/sales-orders/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/sales-orders/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<SalesOrder>>(`/sales-orders/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async cancel(id: string) {
    const { data } = await apiClient.patch<Envelope<SalesOrder>>(`/sales-orders/${id}/cancel`, null, companyRequest);
    return data.data;
  },
  async deliver(id: string, payload: DeliverPayload) {
    const { data } = await apiClient.patch<Envelope<SalesOrder>>(`/sales-orders/${id}/deliver`, payload, companyRequest);
    return data.data;
  },
  async createInvoice(id: string) {
    const { data } = await apiClient.post<Envelope<SalesInvoice>>(`/sales-orders/${id}/create-invoice`, null, companyRequest);
    return data.data;
  },
};

export const salesInvoiceApi = {
  async list(filters: { search?: string; status?: string; customer_id?: string; branch_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<SalesInvoice>>('/sales-invoices', {
      ...companyRequest, params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<SalesInvoice>>(`/sales-invoices/${id}`, companyRequest);
    return data.data;
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<SalesInvoice>>(`/sales-invoices/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async markPaid(id: string, amount?: number) {
    const { data } = await apiClient.patch<Envelope<SalesInvoice>>(
      `/sales-invoices/${id}/mark-paid`,
      amount !== undefined ? { amount } : {},
      companyRequest,
    );
    return data.data;
  },
  async cancel(id: string) {
    const { data } = await apiClient.patch<Envelope<SalesInvoice>>(`/sales-invoices/${id}/cancel`, null, companyRequest);
    return data.data;
  },
  async submitEta(id: string) {
    const { data } = await apiClient.post<Envelope<SalesInvoice>>(`/sales-invoices/${id}/submit-eta`, null, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/sales-invoices/${id}`, companyRequest);
  },
};

export const salesReturnApi = {
  async list(filters: { search?: string; status?: string; customer_id?: string; branch_id?: string; page?: number; per_page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<SalesReturn>>('/sales-returns', {
      ...companyRequest, params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<SalesReturn>>(`/sales-returns/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreSalesReturnPayload) {
    const { data } = await apiClient.post<Envelope<SalesReturn>>('/sales-returns', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreSalesReturnPayload) {
    const { data } = await apiClient.patch<Envelope<SalesReturn>>(`/sales-returns/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/sales-returns/${id}`, companyRequest);
  },
  async confirm(id: string) {
    const { data } = await apiClient.patch<Envelope<SalesReturn>>(`/sales-returns/${id}/confirm`, null, companyRequest);
    return data.data;
  },
  async complete(id: string) {
    const { data } = await apiClient.patch<Envelope<SalesReturn>>(`/sales-returns/${id}/complete`, null, companyRequest);
    return data.data;
  },
};
