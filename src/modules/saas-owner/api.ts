import { apiClient } from '../../api/client';
import type {
  CompanyDetail,
  CompanyFilters,
  CompanySummary,
  CompanyUsage,
  CreateCompanyPayload,
  DashboardSnapshot,
  ExtendSubscriptionPayload,
  Paginated,
  SaasOwnerProfile,
  UpdateCompanyPayload,
} from './types';

/**
 * All SaaS console requests must ride the saas token — pinning `tokenKind`
 * keeps the interceptor honest even if a company token is also in storage.
 */
const saasRequest = { tokenKind: 'saas' as const };

interface Envelope<T> {
  data: T;
  success?: boolean;
  message?: string;
}

export const saasApi = {
  auth: {
    async login(email: string, password: string) {
      const { data } = await apiClient.post<
        Envelope<{ token: string; owner: SaasOwnerProfile }>
      >('/saas/auth/login', { email, password }, { tokenKind: 'none' });
      return data.data;
    },

    async me() {
      const { data } = await apiClient.get<Envelope<SaasOwnerProfile>>(
        '/saas/auth/me',
        saasRequest,
      );
      return data.data;
    },

    async logout() {
      await apiClient.post('/saas/auth/logout', null, saasRequest);
    },
  },

  dashboard: {
    async snapshot() {
      const { data } = await apiClient.get<Envelope<DashboardSnapshot>>(
        '/saas/dashboard',
        saasRequest,
      );
      return data.data;
    },
  },

  companies: {
    async list(filters: CompanyFilters = {}) {
      const { data } = await apiClient.get<Paginated<CompanySummary>>('/saas/companies', {
        ...saasRequest,
        params: Object.fromEntries(
          Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
        ),
      });
      return data;
    },

    async show(id: string) {
      const { data } = await apiClient.get<{ data: CompanyDetail }>(
        `/saas/companies/${id}`,
        saasRequest,
      );
      return data.data;
    },

    async create(payload: CreateCompanyPayload) {
      const { data } = await apiClient.post<{ data: CompanyDetail }>(
        '/saas/companies',
        payload,
        saasRequest,
      );
      return data.data;
    },

    async update(id: string, payload: UpdateCompanyPayload) {
      const { data } = await apiClient.patch<{ data: CompanySummary }>(
        `/saas/companies/${id}`,
        payload,
        saasRequest,
      );
      return data.data;
    },

    async deactivate(id: string) {
      await apiClient.delete(`/saas/companies/${id}`, saasRequest);
    },

    async usage(id: string) {
      const { data } = await apiClient.get<{ data: CompanyUsage }>(
        `/saas/companies/${id}/usage`,
        saasRequest,
      );
      return data.data;
    },

    async extend(id: string, payload: ExtendSubscriptionPayload) {
      const { data } = await apiClient.post<{ data: CompanySummary }>(
        `/saas/companies/${id}/extend`,
        payload,
        saasRequest,
      );
      return data.data;
    },
  },

  billing: {
    async overview() {
      const { data } = await apiClient.get<Envelope<SaasBillingOverview>>('/saas/billing/overview', saasRequest);
      return data.data;
    },
    async planPrices() {
      const { data } = await apiClient.get<Envelope<Record<string, number>>>('/saas/billing/plan-prices', saasRequest);
      return data.data;
    },
    async listInvoices(params: Record<string, unknown> = {}) {
      const clean = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
      );
      const { data } = await apiClient.get<Paginated<SaasBillingInvoice>>('/saas/billing/invoices', {
        ...saasRequest, params: clean,
      });
      return data;
    },
    async showInvoice(id: string) {
      const { data } = await apiClient.get<Envelope<SaasBillingInvoice>>(`/saas/billing/invoices/${id}`, saasRequest);
      return data.data;
    },
    async createInvoice(payload: StoreSaasInvoicePayload) {
      const { data } = await apiClient.post<Envelope<SaasBillingInvoice>>('/saas/billing/invoices', payload, saasRequest);
      return data.data;
    },
    async sendInvoice(id: string) {
      const { data } = await apiClient.patch<Envelope<SaasBillingInvoice>>(`/saas/billing/invoices/${id}/send`, {}, saasRequest);
      return data.data;
    },
    async listPayments(params: Record<string, unknown> = {}) {
      const clean = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
      );
      const { data } = await apiClient.get<Paginated<SaasBillingPayment>>('/saas/billing/payments', {
        ...saasRequest, params: clean,
      });
      return data;
    },
    async recordPayment(payload: StoreSaasPaymentPayload) {
      const { data } = await apiClient.post<Envelope<SaasBillingPayment>>('/saas/billing/payments', payload, saasRequest);
      return data.data;
    },
  },
};

// ---- Billing types ----
export interface SaasBillingOverview {
  mrr: number;
  active_companies: number;
  collected_mtd: number;
  outstanding: number;
  overdue_count: number;
  trend: Array<{ month: string; revenue: number }>;
  by_plan: Array<{ plan: string; count: number; mrr: number }>;
}

export interface SaasBillingInvoice {
  id: string;
  company_id: string;
  invoice_number: string;
  period_start: string;
  period_end: string;
  plan: string;
  amount: number;
  tax: number;
  total: number;
  amount_paid: number;
  issued_at: string;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes: string | null;
  company?: { id: string; name: string; name_ar: string; subscription_plan?: string };
}

export interface SaasBillingPayment {
  id: string;
  saas_invoice_id: string;
  company_id: string;
  payment_date: string;
  amount: number;
  payment_method: 'bank_transfer' | 'credit_card' | 'cash' | 'manual';
  reference: string | null;
  notes: string | null;
  invoice?: { id: string; invoice_number: string; total: number };
  company?: { id: string; name: string; name_ar: string };
}

export interface StoreSaasInvoicePayload {
  company_id: string;
  period_start: string;
  period_end: string;
  plan?: string;
  amount?: number;
  tax?: number;
  issued_at?: string;
  due_date?: string;
  notes?: string;
}

export interface StoreSaasPaymentPayload {
  saas_invoice_id: string;
  amount: number;
  payment_date?: string;
  payment_method?: 'bank_transfer' | 'credit_card' | 'cash' | 'manual';
  reference?: string;
  notes?: string;
}
