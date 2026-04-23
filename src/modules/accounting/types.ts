export interface PaginatedMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
}
export interface Paginated<T> {
  data: T[];
  meta?: PaginatedMeta;
}

export type AccountCategory = 'assets' | 'liabilities' | 'equity' | 'revenue' | 'expenses';
export type NormalBalance = 'debit' | 'credit';

export interface AccountType {
  id: string;
  name: string;
  name_ar: string;
  code: string;
  normal_balance: NormalBalance;
  category: AccountCategory;
  is_active: boolean;
}

export interface ChartOfAccount {
  id: string;
  code: string;
  name: string;
  name_ar: string;
  account_type_id: string;
  parent_account_id: string | null;
  is_active: boolean;
  account_type?: AccountType;
}

export interface Category {
  id: string;
  name: string;
  name_ar: string;
  is_active: boolean;
}

export type JournalStatus = 'draft' | 'posted';
export type JournalRefType =
  | 'manual' | 'sales_invoice' | 'purchase_invoice' | 'stock_transfer'
  | 'production' | 'bank_transfer' | 'payment' | 'adjustment'
  | 'revenue' | 'expense' | 'debit_note' | 'credit_note';

export interface JournalEntry {
  id: string;
  branch_id: string;
  journal_number: string;
  date: string;
  reference_type: JournalRefType;
  reference_id: string | null;
  description: string | null;
  description_ar: string | null;
  total_debit: number;
  total_credit: number;
  status: JournalStatus;
  lines?: JournalEntryLine[];
}

export interface JournalEntryLine {
  id?: string;
  account_id: string;
  account?: { id: string; code: string; name: string; name_ar: string };
  debit: number;
  credit: number;
  description: string | null;
}

export interface StoreJournalEntryPayload {
  date?: string;
  branch_id?: string;
  description?: string | null;
  description_ar?: string | null;
  post_immediately?: boolean;
  lines: Array<{
    account_id?: string;
    account_code?: string;
    debit?: number;
    credit?: number;
    description?: string | null;
  }>;
}

export interface BankAccount {
  id: string;
  branch_id: string;
  bank_name: string;
  bank_name_ar: string;
  account_number: string;
  account_name: string;
  currency: string;
  current_balance: number;
  gl_account_id: string | null;
  is_active: boolean;
  gl_account?: { id: string; code: string; name: string; name_ar: string } | null;
}

export interface BankTransaction {
  id: string;
  bank_account_id: string;
  transaction_date: string;
  description: string;
  reference: string | null;
  debit: number;
  credit: number;
  running_balance: number;
  is_reconciled: boolean;
  reconciled_with_type: string | null;
  reconciled_with_id: string | null;
  bank_account?: { id: string; bank_name: string; bank_name_ar: string; account_number: string };
}

export interface BankTransfer {
  id: string;
  branch_id: string;
  transfer_number: string;
  from_bank_account_id: string;
  to_bank_account_id: string;
  amount: number;
  transfer_date: string;
  reference: string | null;
  notes: string | null;
  from_bank_account?: { id: string; bank_name: string; bank_name_ar: string };
  to_bank_account?: { id: string; bank_name: string; bank_name_ar: string };
}

export type PaymentMethod = 'bank_transfer' | 'check' | 'cash';
export type PaymentStatus = 'pending' | 'completed';

export interface VendorPayment {
  id: string;
  branch_id: string;
  payment_number: string;
  vendor_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  bank_account_id: string | null;
  reference: string | null;
  status: PaymentStatus;
  vendor?: { id: string; name: string; name_ar: string };
  bank_account?: { id: string; bank_name: string; bank_name_ar: string } | null;
  allocations?: Array<{
    id: string;
    purchase_invoice_id: string;
    amount_allocated: number;
    purchase_invoice?: { id: string; invoice_number: string; grand_total: number; amount_paid: number };
  }>;
}

export interface CustomerPayment {
  id: string;
  branch_id: string;
  payment_number: string;
  customer_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  bank_account_id: string | null;
  reference: string | null;
  status: PaymentStatus;
  customer?: { id: string; name: string; name_ar: string };
  bank_account?: { id: string; bank_name: string; bank_name_ar: string } | null;
  allocations?: Array<{
    id: string;
    sales_invoice_id: string;
    amount_allocated: number;
    sales_invoice?: { id: string; invoice_number: string; grand_total: number; amount_paid: number };
  }>;
}

export type EntryStatus = 'draft' | 'posted';

export interface Revenue {
  id: string;
  branch_id: string;
  entry_number: string;
  date: string;
  revenue_category_id: string;
  account_id: string;
  bank_account_id: string | null;
  description: string | null;
  description_ar: string | null;
  amount: number;
  status: EntryStatus;
  category?: { id: string; name: string; name_ar: string };
  account?: { id: string; code: string; name: string; name_ar: string };
  bank_account?: { id: string; bank_name: string; bank_name_ar: string } | null;
}

export type Expense = Omit<Revenue, 'revenue_category_id'> & { expense_category_id: string };

export type PartyType = 'vendor' | 'customer';
export type NoteStatus = 'draft' | 'confirmed' | 'applied';

export interface Note {
  id: string;
  branch_id: string;
  note_number: string;
  party_type: PartyType;
  vendor_id: string | null;
  customer_id: string | null;
  original_purchase_invoice_id: string | null;
  original_sales_invoice_id: string | null;
  date: string;
  reason: string | null;
  reason_ar: string | null;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  status: NoteStatus;
  vendor?: { id: string; name: string; name_ar: string } | null;
  customer?: { id: string; name: string; name_ar: string } | null;
  lines?: NoteLine[];
}

export interface NoteLine {
  id?: string;
  product_id: string | null;
  description: string | null;
  quantity: number;
  unit_price: number;
  tax_id: string | null;
  tax_amount: number;
  line_total: number;
  product?: { id: string; name: string; name_ar: string; sku: string } | null;
  tax?: { id: string; name: string; rate: number; type: string } | null;
}

export interface TrialBalanceReport {
  rows: Array<{
    account_id: string;
    code: string;
    name: string;
    name_ar: string;
    normal_balance: NormalBalance;
    debit: number;
    credit: number;
    balance_debit: number;
    balance_credit: number;
  }>;
  total_debit: number;
  total_credit: number;
  balanced: boolean;
}

export interface BalanceSheetReport {
  as_of: string;
  assets: Array<{ account_id: string | null; code: string; name: string; name_ar: string; balance: number }>;
  liabilities: Array<{ account_id: string | null; code: string; name: string; name_ar: string; balance: number }>;
  equity: Array<{ account_id: string | null; code: string; name: string; name_ar: string; balance: number }>;
  total_assets: number;
  total_liabilities: number;
  total_equity: number;
  balanced: boolean;
}

export interface PLReport {
  from_date: string | null;
  to_date: string | null;
  revenue: Array<{ code: string; name: string; name_ar: string; amount: number }>;
  expenses: Array<{ code: string; name: string; name_ar: string; amount: number }>;
  total_revenue: number;
  total_expenses: number;
  net_profit: number;
}

export interface GLReport {
  groups: Array<{
    account_id: string;
    code: string;
    name: string;
    name_ar: string;
    total_debit: number;
    total_credit: number;
    lines: Array<{
      journal_number: string;
      date: string;
      reference_type: string;
      description: string | null;
      debit: number;
      credit: number;
    }>;
  }>;
}

export interface AccountStatementReport {
  account: { id: string; code: string; name: string; name_ar: string };
  opening_balance: number;
  rows: Array<{
    journal_number: string;
    date: string;
    reference_type: string;
    description: string | null;
    debit: number;
    credit: number;
    running_balance: number;
  }>;
  closing_balance: number;
}

export interface AccountBalanceReport {
  rows: Array<{
    account_id: string;
    code: string;
    name: string;
    name_ar: string;
    category: AccountCategory;
    normal_balance: NormalBalance;
    balance: number;
  }>;
}

export interface CashFlowReport {
  operating: Array<{ journal_number: string; date: string; reference_type: string; description: string | null; amount: number }>;
  investing: Array<{ journal_number: string; date: string; reference_type: string; description: string | null; amount: number }>;
  financing: Array<{ journal_number: string; date: string; reference_type: string; description: string | null; amount: number }>;
  operating_total: number;
  investing_total: number;
  financing_total: number;
  net_change: number;
}

export interface ExpenseReport {
  total: number;
  by_category: Array<{ name: string; name_ar: string | null; amount: number; percent: number }>;
}

export interface AccountingDashboard {
  mtd_revenue: number;
  mtd_expenses: number;
  mtd_net_profit: number;
  cash_balance: number;
  bank_count: number;
  trend: Array<{ month: string; revenue: number; expenses: number }>;
}
