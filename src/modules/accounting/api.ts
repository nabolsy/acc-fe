import { apiClient } from '../../api/client';
import type {
  AccountBalanceReport,
  AccountStatementReport,
  AccountType,
  AccountingDashboard,
  BalanceSheetReport,
  BankAccount,
  BankTransaction,
  BankTransfer,
  CashFlowReport,
  Category,
  ChartOfAccount,
  CustomerPayment,
  Expense,
  ExpenseReport,
  GLReport,
  JournalEntry,
  Note,
  PLReport,
  Paginated,
  Revenue,
  StoreJournalEntryPayload,
  TrialBalanceReport,
  VendorPayment,
} from './types';

const cr = { tokenKind: 'company' as const };
type Env<T> = { data: T };

const clean = (o: object) =>
  Object.fromEntries(
    Object.entries(o as Record<string, unknown>).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null,
    ),
  );

const list = async <T>(url: string, params: object = {}) => {
  const { data } = await apiClient.get<Env<T[]>>(url, { ...cr, params: clean(params) });
  return data.data;
};
const pag = async <T>(url: string, params: object = {}) => {
  const { data } = await apiClient.get<Paginated<T>>(url, { ...cr, params: clean(params) });
  return data;
};
const get = async <T>(url: string) => {
  const { data } = await apiClient.get<Env<T>>(url, cr);
  return data.data;
};

export const accountTypeApi = {
  list: (params: { category?: string } = {}) => list<AccountType>('/account-types', params),
  create: async (p: Partial<AccountType>) => (await apiClient.post<Env<AccountType>>('/account-types', p, cr)).data.data,
  update: async (id: string, p: Partial<AccountType>) => (await apiClient.patch<Env<AccountType>>(`/account-types/${id}`, p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/account-types/${id}`, cr),
};

export const coaApi = {
  list: (params: { type_id?: string; active?: string } = {}) => list<ChartOfAccount>('/chart-of-accounts', params),
  show: (id: string) => get<ChartOfAccount>(`/chart-of-accounts/${id}`),
  create: async (p: Partial<ChartOfAccount>) => (await apiClient.post<Env<ChartOfAccount>>('/chart-of-accounts', p, cr)).data.data,
  update: async (id: string, p: Partial<ChartOfAccount>) => (await apiClient.patch<Env<ChartOfAccount>>(`/chart-of-accounts/${id}`, p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/chart-of-accounts/${id}`, cr),
};

export const categoryApi = (kind: 'revenue' | 'expense') => ({
  list: () => list<Category>(`/${kind}-categories`),
  create: async (p: Partial<Category>) => (await apiClient.post<Env<Category>>(`/${kind}-categories`, p, cr)).data.data,
  update: async (id: string, p: Partial<Category>) => (await apiClient.patch<Env<Category>>(`/${kind}-categories/${id}`, p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/${kind}-categories/${id}`, cr),
});

export const journalEntryApi = {
  list: (params: Record<string, unknown> = {}) => pag<JournalEntry>('/journal-entries', params),
  show: (id: string) => get<JournalEntry>(`/journal-entries/${id}`),
  create: async (p: StoreJournalEntryPayload) => (await apiClient.post<Env<JournalEntry>>('/journal-entries', p, cr)).data.data,
  post: async (id: string) => (await apiClient.patch<Env<JournalEntry>>(`/journal-entries/${id}/post`, {}, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/journal-entries/${id}`, cr),
};

export const bankAccountApi = {
  list: (params: { active?: string } = {}) => list<BankAccount>('/bank-accounts', params),
  show: (id: string) => get<BankAccount>(`/bank-accounts/${id}`),
  create: async (p: Partial<BankAccount>) => (await apiClient.post<Env<BankAccount>>('/bank-accounts', p, cr)).data.data,
  update: async (id: string, p: Partial<BankAccount>) => (await apiClient.patch<Env<BankAccount>>(`/bank-accounts/${id}`, p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/bank-accounts/${id}`, cr),
};

export const bankTransactionApi = {
  list: (params: Record<string, unknown> = {}) => pag<BankTransaction>('/bank-transactions', params),
  record: async (p: Record<string, unknown>) => (await apiClient.post<Env<BankTransaction>>('/bank-transactions', p, cr)).data.data,
  reconcile: async (id: string, p: Record<string, unknown>) =>
    (await apiClient.patch<Env<BankTransaction>>(`/bank-transactions/${id}/reconcile`, p, cr)).data.data,
};

export const bankTransferApi = {
  list: (params: Record<string, unknown> = {}) => pag<BankTransfer>('/bank-transfers', params),
  create: async (p: Record<string, unknown>) => (await apiClient.post<Env<BankTransfer>>('/bank-transfers', p, cr)).data.data,
};

export const vendorPaymentApi = {
  list: (params: Record<string, unknown> = {}) => pag<VendorPayment>('/vendor-payments', params),
  show: (id: string) => get<VendorPayment>(`/vendor-payments/${id}`),
  create: async (p: Record<string, unknown>) => (await apiClient.post<Env<VendorPayment>>('/vendor-payments', p, cr)).data.data,
};

export const customerPaymentApi = {
  list: (params: Record<string, unknown> = {}) => pag<CustomerPayment>('/customer-payments', params),
  show: (id: string) => get<CustomerPayment>(`/customer-payments/${id}`),
  create: async (p: Record<string, unknown>) => (await apiClient.post<Env<CustomerPayment>>('/customer-payments', p, cr)).data.data,
};

export const revenueApi = {
  list: (params: Record<string, unknown> = {}) => pag<Revenue>('/revenues', params),
  create: async (p: Record<string, unknown>) => (await apiClient.post<Env<Revenue>>('/revenues', p, cr)).data.data,
  update: async (id: string, p: Record<string, unknown>) => (await apiClient.patch<Env<Revenue>>(`/revenues/${id}`, p, cr)).data.data,
  post: async (id: string) => (await apiClient.patch<Env<Revenue>>(`/revenues/${id}/post`, {}, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/revenues/${id}`, cr),
};

export const expenseApi = {
  list: (params: Record<string, unknown> = {}) => pag<Expense>('/expenses', params),
  create: async (p: Record<string, unknown>) => (await apiClient.post<Env<Expense>>('/expenses', p, cr)).data.data,
  update: async (id: string, p: Record<string, unknown>) => (await apiClient.patch<Env<Expense>>(`/expenses/${id}`, p, cr)).data.data,
  post: async (id: string) => (await apiClient.patch<Env<Expense>>(`/expenses/${id}/post`, {}, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/expenses/${id}`, cr),
};

export const noteApi = (kind: 'debit' | 'credit') => {
  const path = kind === 'debit' ? 'debit-notes' : 'credit-notes';
  return {
    list: (params: Record<string, unknown> = {}) => pag<Note>(`/${path}`, params),
    show: (id: string) => get<Note>(`/${path}/${id}`),
    create: async (p: Record<string, unknown>) => (await apiClient.post<Env<Note>>(`/${path}`, p, cr)).data.data,
    update: async (id: string, p: Record<string, unknown>) => (await apiClient.patch<Env<Note>>(`/${path}/${id}`, p, cr)).data.data,
    confirm: async (id: string) => (await apiClient.patch<Env<Note>>(`/${path}/${id}/confirm`, {}, cr)).data.data,
    delete: (id: string) => apiClient.delete(`/${path}/${id}`, cr),
  };
};

export const reportsApi = {
  dashboard: (params: Record<string, unknown> = {}) => get<AccountingDashboard>('/reports/accounting-dashboard' + qp(params)),
  trialBalance: (params: Record<string, unknown> = {}) => get<TrialBalanceReport>('/reports/trial-balance' + qp(params)),
  balanceSheet: (params: Record<string, unknown> = {}) => get<BalanceSheetReport>('/reports/balance-sheet' + qp(params)),
  profitLoss: (params: Record<string, unknown> = {}) => get<PLReport>('/reports/profit-loss' + qp(params)),
  generalLedger: (params: Record<string, unknown> = {}) => get<GLReport>('/reports/ledger-summary' + qp(params)),
  accountStatement: (id: string, params: Record<string, unknown> = {}) =>
    get<AccountStatementReport>(`/reports/account-statement/${id}` + qp(params)),
  accountBalance: (params: Record<string, unknown> = {}) => get<AccountBalanceReport>('/reports/account-balance' + qp(params)),
  cashFlow: (params: Record<string, unknown> = {}) => get<CashFlowReport>('/reports/cash-flow' + qp(params)),
  expenseReport: (params: Record<string, unknown> = {}) => get<ExpenseReport>('/reports/expense-report' + qp(params)),
};

const qp = (params: object) => {
  const q = new URLSearchParams(clean(params) as Record<string, string>).toString();
  return q ? `?${q}` : '';
};

// ===== Wave 3 additions =====

export interface WhtRate {
  id: string;
  code: string;
  name: string;
  name_ar: string;
  rate: number;
  payable_account_id: string | null;
  is_active: boolean;
  payable_account?: { id: string; code: string; name: string } | null;
}

export const whtApi = {
  list: (params: { active?: string } = {}) => list<WhtRate>('/withholding-tax-rates', params),
  create: async (p: Partial<WhtRate>) =>
    (await apiClient.post<Env<WhtRate>>('/withholding-tax-rates', p, cr)).data.data,
  update: async (id: string, p: Partial<WhtRate>) =>
    (await apiClient.patch<Env<WhtRate>>(`/withholding-tax-rates/${id}`, p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/withholding-tax-rates/${id}`, cr),
};

export interface PeriodLock {
  id: string;
  scope: 'year' | 'month';
  locked_through: string;
  notes: string | null;
  close_journal_entry?: { id: string; journal_number: string } | null;
  created_at: string;
}

export interface YearEndPreview {
  year: number;
  period_start: string;
  period_end: string;
  summary: {
    accounts: Array<{ account_id: string; code: string; name: string; category: string; balance: number }>;
    revenue_total: number;
    expense_total: number;
    net_income: number;
  };
  net_income: number;
}

export const yearEndApi = {
  async locks() {
    const { data } = await apiClient.get<Env<{ locks: PeriodLock[]; effective_cutoff: string | null }>>(
      '/year-end/locks', cr,
    );
    return data.data;
  },
  async preview(year: number, branchId?: string) {
    const { data } = await apiClient.get<Env<YearEndPreview>>(
      '/year-end/preview' + qp({ year, branch_id: branchId }), cr,
    );
    return data.data;
  },
  async close(year: number, branchId?: string) {
    const { data } = await apiClient.post<Env<YearEndPreview & { journal_entry_id: string; period_lock_id: string }>>(
      '/year-end/close', { year, branch_id: branchId }, cr,
    );
    return data.data;
  },
};

export interface VatReturn {
  period: string;
  period_start: string;
  period_end: string;
  sales: VatBucket;
  purchases: VatBucket;
  output_vat: number;
  input_vat: number;
  net_vat_payable: number;
  net_vat_refundable: number;
  is_refund: boolean;
}
export interface VatBucket {
  invoice_count: number;
  total_net: number;
  total_tax: number;
  total_gross: number;
  by_rate: Array<{ label: string; rate: number; net: number; tax: number; invoices: number }>;
}

export const vatReturnApi = {
  async fetch(period: string, branchId?: string) {
    const { data } = await apiClient.get<Env<VatReturn>>(
      '/reports/vat-return' + qp({ period, branch_id: branchId }), cr,
    );
    return data.data;
  },
};

export interface Budget {
  id: string;
  branch_id: string | null;
  account_id: string;
  period: string;
  amount: number;
  notes: string | null;
  account?: { id: string; code: string; name: string; name_ar: string } | null;
}

export interface BudgetReport {
  category: 'revenue' | 'expenses';
  from_period: string | null;
  to_period: string | null;
  rows: Array<{
    account_id: string; code: string; name: string; name_ar: string;
    budget: number; actual: number; variance: number; variance_pct: number | null;
  }>;
  total_budget: number;
  total_actual: number;
  total_variance: number;
}

export const budgetApi = {
  list: (params: Record<string, unknown> = {}) => list<Budget>('/budgets', params),
  async report(params: { from_period?: string; to_period?: string; category?: 'revenue' | 'expenses'; branch_id?: string }) {
    const { data } = await apiClient.get<Env<BudgetReport>>('/budgets/report' + qp(params), cr);
    return data.data;
  },
  create: async (p: { account_id: string; period: string; amount: number; branch_id?: string | null; notes?: string | null }) =>
    (await apiClient.post<Env<Budget>>('/budgets', p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/budgets/${id}`, cr),
};

export interface PrepaidExpense {
  id: string;
  branch_id: string;
  reference: string;
  description: string;
  description_ar: string;
  start_date: string;
  end_date: string;
  period_months: number;
  total_amount: number;
  monthly_amount: number;
  amortized_to_date: number;
  prepaid_account_id: string;
  expense_account_id: string;
  status: 'draft' | 'active' | 'fully_amortized' | 'cancelled';
  prepaid_account?: { id: string; code: string; name: string } | null;
  expense_account?: { id: string; code: string; name: string } | null;
  schedules?: Array<{ id: string; period: string; planned_amount: number; posted_amount: number | null; posted_at: string | null }>;
}

export const prepaidApi = {
  list: (params: { status?: string; branch_id?: string } = {}) => list<PrepaidExpense>('/prepaid-expenses', params),
  show: (id: string) => get<PrepaidExpense>(`/prepaid-expenses/${id}`),
  create: async (p: Record<string, unknown>) =>
    (await apiClient.post<Env<PrepaidExpense>>('/prepaid-expenses', p, cr)).data.data,
  activate: async (id: string) =>
    (await apiClient.patch<Env<PrepaidExpense>>(`/prepaid-expenses/${id}/activate`, {}, cr)).data.data,
  cancel: async (id: string) =>
    (await apiClient.patch<Env<PrepaidExpense>>(`/prepaid-expenses/${id}/cancel`, {}, cr)).data.data,
  postAmortization: async (period: string, branchId?: string) => {
    const { data } = await apiClient.post<Env<{ posted_count: number; period: string }>>(
      '/prepaid-expenses/post-amortization', { period, branch_id: branchId }, cr,
    );
    return data.data;
  },
};

// ===== Wave 4 — Tier 2 Financial Compliance =====

export interface Currency {
  code: string;
  name: string;
  name_ar: string;
  symbol: string;
  decimals: number;
  is_active: boolean;
}

export interface ExchangeRate {
  id: string;
  from_currency: string;
  to_currency: string;
  rate: string | number;
  effective_date: string;
  source: string | null;
}

export const currencyApi = {
  list: () => list<Currency>('/currencies'),
};

export const exchangeRateApi = {
  list: (params: Record<string, unknown> = {}) => list<ExchangeRate>('/exchange-rates', params),
  create: async (p: {
    from_currency: string; to_currency: string; rate: number; effective_date: string; source?: string;
  }) => (await apiClient.post<Env<ExchangeRate>>('/exchange-rates', p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/exchange-rates/${id}`, cr),
  async lookup(from: string, to?: string, date?: string) {
    const { data } = await apiClient.get<Env<{ from: string; to: string; date: string; rate: number | null }>>(
      '/exchange-rates/lookup' + qp({ from, to, date }), cr,
    );
    return data.data;
  },
};

export interface FxRevalRow {
  invoice_id: string;
  invoice_number: string;
  currency: string;
  outstanding_foreign: number;
  invoice_rate: number;
  current_rate: number;
  booked_base: number;
  restated_base: number;
  unrealized: number;
}

export interface FxRevalPreview {
  as_of: string;
  base_currency: string;
  ar: { rows: FxRevalRow[]; by_currency: Record<string, number> };
  ap: { rows: FxRevalRow[]; by_currency: Record<string, number> };
  ar_unrealized_total: number;
  ap_unrealized_total: number;
}

export const fxRevaluationApi = {
  async preview(asOf: string, branchId?: string) {
    const { data } = await apiClient.get<Env<FxRevalPreview>>(
      '/fx-revaluation/preview' + qp({ as_of: asOf, branch_id: branchId }), cr,
    );
    return data.data;
  },
  async post(asOf: string, branchId?: string) {
    const { data } = await apiClient.post<Env<{ journal_entry_id: string; journal_number: string; preview: FxRevalPreview }>>(
      '/fx-revaluation/post', { as_of: asOf, branch_id: branchId }, cr,
    );
    return data.data;
  },
};

export interface BankStatement {
  id: string;
  bank_account_id: string;
  period_start: string;
  period_end: string;
  opening_balance: number | string;
  closing_balance: number | string;
  status: 'draft' | 'in_progress' | 'reconciled';
  source_file: string | null;
  bank_account?: { id: string; bank_name: string; account_number: string; currency: string };
  lines?: BankStatementLine[];
}

export interface BankStatementLine {
  id: string;
  bank_statement_id: string;
  transaction_date: string;
  description: string;
  reference: string | null;
  debit: number | string;
  credit: number | string;
  status: 'unmatched' | 'matched' | 'ignored';
  matched_transaction_id: string | null;
  match_reason: string | null;
}

export interface BankReconSummary {
  statement_id: string;
  bank_account_id: string;
  period_start: string;
  period_end: string;
  opening_balance: number;
  closing_balance: number;
  line_totals: { debit: number; credit: number };
  counts: { matched: number; unmatched: number; ignored: number };
  expected_closing: number;
  variance: number;
  status: string;
}

export const bankReconApi = {
  list: (params: Record<string, unknown> = {}) => list<BankStatement>('/bank-reconciliation', params),
  show: (id: string) => get<BankStatement>(`/bank-reconciliation/${id}`),
  summary: (id: string) => get<BankReconSummary>(`/bank-reconciliation/${id}/summary`),
  create: async (p: {
    bank_account_id: string;
    period_start: string;
    period_end: string;
    opening_balance?: number;
    closing_balance?: number;
    source_file?: string;
    lines?: Array<{ transaction_date: string; description: string; reference?: string; debit?: number; credit?: number }>;
  }) => (await apiClient.post<Env<BankStatement>>('/bank-reconciliation', p, cr)).data.data,
  autoMatch: async (id: string) =>
    (await apiClient.post<Env<BankReconSummary>>(`/bank-reconciliation/${id}/auto-match`, {}, cr)).data.data,
  finalize: async (id: string) =>
    (await apiClient.post<Env<BankStatement>>(`/bank-reconciliation/${id}/finalize`, {}, cr)).data.data,
  matchLine: async (lineId: string, bankTransactionId: string) =>
    (await apiClient.post<Env<BankStatementLine>>(`/bank-reconciliation/lines/${lineId}/match`, { bank_transaction_id: bankTransactionId }, cr)).data.data,
  ignoreLine: async (lineId: string) =>
    (await apiClient.post<Env<BankStatementLine>>(`/bank-reconciliation/lines/${lineId}/ignore`, {}, cr)).data.data,
};

export interface AgingInvoice {
  id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  days_overdue: number;
  currency: string;
  outstanding_foreign: number;
  outstanding_base: number;
  bucket: 'not_due' | '0_30' | '31_60' | '61_90' | '90_plus';
}

export interface AgingRow {
  party_id: string;
  party_name: string;
  party_name_ar: string;
  buckets: { not_due: number; '0_30': number; '31_60': number; '61_90': number; '90_plus': number };
  total: number;
  currencies: Record<string, number>;
  invoices: AgingInvoice[];
}

export interface AgingReport {
  as_of: string;
  base_currency: string;
  rows: AgingRow[];
  totals: { not_due: number; '0_30': number; '31_60': number; '61_90': number; '90_plus': number; grand: number };
}

export const agingApi = {
  ar: async (asOf?: string, branchId?: string) => {
    const { data } = await apiClient.get<Env<AgingReport>>('/reports/ar-aging' + qp({ as_of: asOf, branch_id: branchId }), cr);
    return data.data;
  },
  ap: async (asOf?: string, branchId?: string) => {
    const { data } = await apiClient.get<Env<AgingReport>>('/reports/ap-aging' + qp({ as_of: asOf, branch_id: branchId }), cr);
    return data.data;
  },
};

export interface CostCenter {
  id: string;
  code: string;
  name: string;
  name_ar: string;
  parent_id: string | null;
  is_active: boolean;
  parent?: { id: string; code: string; name: string } | null;
}

export const costCenterApi = {
  list: () => list<CostCenter>('/cost-centers'),
  create: async (p: Partial<CostCenter>) =>
    (await apiClient.post<Env<CostCenter>>('/cost-centers', p, cr)).data.data,
  update: async (id: string, p: Partial<CostCenter>) =>
    (await apiClient.patch<Env<CostCenter>>(`/cost-centers/${id}`, p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/cost-centers/${id}`, cr),
};

export interface RecurringJournalLine {
  id: string;
  account_id: string;
  cost_center_id: string | null;
  debit: number | string;
  credit: number | string;
  description: string | null;
  account?: { id: string; code: string; name: string };
  cost_center?: { id: string; code: string; name: string } | null;
}

export interface RecurringJournal {
  id: string;
  branch_id: string;
  name: string;
  name_ar: string | null;
  frequency: 'monthly' | 'quarterly' | 'yearly';
  start_date: string;
  next_run_date: string;
  last_run_date: string | null;
  end_date: string | null;
  is_active: boolean;
  description: string | null;
  lines?: RecurringJournalLine[];
}

export const recurringJournalApi = {
  list: () => list<RecurringJournal>('/recurring-journals'),
  create: async (p: {
    name: string; name_ar?: string; frequency: 'monthly' | 'quarterly' | 'yearly';
    start_date: string; next_run_date?: string; end_date?: string; branch_id?: string; description?: string;
    lines: Array<{ account_id: string; cost_center_id?: string | null; debit?: number; credit?: number; description?: string }>;
  }) => (await apiClient.post<Env<RecurringJournal>>('/recurring-journals', p, cr)).data.data,
  delete: (id: string) => apiClient.delete(`/recurring-journals/${id}`, cr),
  async run(asOf?: string) {
    const { data } = await apiClient.post<Env<{
      as_of: string; posted_count: number;
      posted: Array<{ template_id: string; name: string; journal_entry_id: string; journal_number: string }>;
    }>>('/recurring-journals/run', { as_of: asOf }, cr);
    return data.data;
  },
};
