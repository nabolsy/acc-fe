export type PaymentTerms = 'immediate' | 'net_15' | 'net_30' | 'net_60' | 'net_90';

export interface Customer {
  id: string;
  name: string;
  name_ar: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  address_ar: string | null;
  country_id: string | null;
  city_id: string | null;
  district_id: string | null;
  tax_number: string | null;
  payment_terms: PaymentTerms;
  contact_person: string | null;
  contact_person_ar: string | null;
  credit_limit: number | null;
  notes: string | null;
  notes_ar: string | null;
  is_active: boolean;
  created_at: string | null;
}

export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';

interface LineProduct {
  id: string;
  name: string;
  name_ar: string;
  sku: string;
  type?: string;
  unit_abbreviation?: string | null;
}

export interface QuotationLine {
  id?: string;
  product_id: string;
  product?: LineProduct | null;
  description?: string | null;
  quantity: number;
  unit_price: number;
  tax_id: string | null;
  tax_rate?: number | null;
  tax_type?: 'inclusive' | 'exclusive' | null;
  tax_amount: number;
  discount_percent: number;
  line_total: number;
}

export interface Quotation {
  id: string;
  quotation_number: string;
  branch_id: string;
  customer_id: string;
  customer?: { id: string; name: string; name_ar: string } | null;
  status: QuotationStatus;
  quotation_date: string | null;
  expiry_date: string | null;
  subtotal: number;
  tax_total: number;
  discount_total: number;
  grand_total: number;
  notes: string | null;
  notes_ar: string | null;
  converted_to_sales_order_id: string | null;
  lines_count?: number;
  lines?: QuotationLine[];
  created_at: string | null;
}

export type SalesOrderStatus = 'draft' | 'confirmed' | 'delivered' | 'invoiced' | 'cancelled';
export type DeliveryStatus = 'pending' | 'partial' | 'complete';
export type InvoiceFlagStatus = 'not_invoiced' | 'invoiced' | 'paid';

export interface SalesOrderLine {
  id: string;
  product_id: string;
  product?: LineProduct | null;
  description?: string | null;
  ordered_qty: number;
  delivered_qty: number;
  unit_price: number;
  tax_id: string | null;
  tax_rate?: number | null;
  tax_type?: 'inclusive' | 'exclusive' | null;
  tax_amount: number;
  discount_percent: number;
  line_total: number;
}

export interface SalesOrder {
  id: string;
  order_number: string;
  branch_id: string;
  customer_id: string;
  customer?: { id: string; name: string; name_ar: string; payment_terms?: PaymentTerms } | null;
  quotation_id: string | null;
  quotation?: { id: string; quotation_number: string } | null;
  status: SalesOrderStatus;
  order_date: string | null;
  delivery_date: string | null;
  subtotal: number;
  tax_total: number;
  discount_total: number;
  grand_total: number;
  delivery_status: DeliveryStatus;
  invoice_status: InvoiceFlagStatus;
  notes: string | null;
  notes_ar: string | null;
  lines_count?: number;
  lines?: SalesOrderLine[];
  created_at: string | null;
}

export type SalesInvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export interface SalesInvoiceLine {
  id: string;
  product_id: string;
  product?: LineProduct | null;
  description?: string | null;
  quantity: number;
  unit_price: number;
  tax_id: string | null;
  tax_amount: number;
  discount_percent: number;
  line_total: number;
}

export type EtaStatus = 'not_submitted' | 'pending' | 'submitted' | 'accepted' | 'rejected' | 'cancelled';

export interface SalesInvoice {
  id: string;
  invoice_number: string;
  branch_id: string;
  customer_id: string;
  customer?: { id: string; name: string; name_ar: string } | null;
  sales_order_id: string | null;
  sales_order?: { id: string; order_number: string } | null;
  status: SalesInvoiceStatus;
  invoice_date: string | null;
  due_date: string | null;
  subtotal: number;
  tax_total: number;
  discount_total: number;
  grand_total: number;
  amount_paid: number;
  amount_due: number;
  eta_status?: EtaStatus;
  eta_uuid?: string | null;
  eta_long_id?: string | null;
  eta_submitted_at?: string | null;
  eta_error?: string | null;
  notes: string | null;
  notes_ar: string | null;
  lines?: SalesInvoiceLine[];
  created_at: string | null;
}

export type SalesReturnStatus = 'draft' | 'confirmed' | 'completed';

export interface SalesReturnLine {
  id: string;
  product_id: string;
  product?: LineProduct | null;
  quantity: number;
  unit_price: number;
  tax_id: string | null;
  tax_amount: number;
  line_total: number;
}

export interface SalesReturn {
  id: string;
  return_number: string;
  branch_id: string;
  customer_id: string;
  customer?: { id: string; name: string; name_ar: string } | null;
  sales_invoice_id: string | null;
  sales_invoice?: { id: string; invoice_number: string } | null;
  warehouse_id: string | null;
  warehouse?: { id: string; name: string; name_ar: string } | null;
  status: SalesReturnStatus;
  return_date: string | null;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  reason: string | null;
  reason_ar: string | null;
  notes: string | null;
  lines_count?: number;
  lines?: SalesReturnLine[];
  created_at: string | null;
}

export interface Paginated<T> {
  data: T[];
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    per_page: number;
    to: number | null;
    total: number;
  };
  links: { first: string | null; last: string | null; prev: string | null; next: string | null };
}

export interface StoreCustomerPayload {
  name: string;
  name_ar: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  address_ar?: string | null;
  country_id?: string | null;
  city_id?: string | null;
  district_id?: string | null;
  tax_number?: string | null;
  payment_terms?: PaymentTerms;
  contact_person?: string | null;
  contact_person_ar?: string | null;
  credit_limit?: number | null;
  notes?: string | null;
  notes_ar?: string | null;
  is_active?: boolean;
}

export interface StoreQuotationPayload {
  customer_id: string;
  quotation_date?: string;
  expiry_date?: string | null;
  notes?: string | null;
  notes_ar?: string | null;
  lines: Array<{
    product_id: string;
    quantity: number;
    unit_price: number;
    tax_id?: string | null;
    discount_percent?: number;
    description?: string | null;
  }>;
}

export interface StoreSalesOrderPayload {
  customer_id: string;
  order_date?: string;
  delivery_date?: string | null;
  notes?: string | null;
  notes_ar?: string | null;
  lines: Array<{
    product_id: string;
    ordered_qty: number;
    unit_price: number;
    tax_id?: string | null;
    discount_percent?: number;
  }>;
}

export interface DeliverPayload {
  warehouse_id: string;
  lines: Array<{ line_id: string; delivered_qty: number }>;
}

export interface StoreSalesReturnPayload {
  customer_id: string;
  sales_invoice_id?: string | null;
  warehouse_id: string;
  return_date?: string;
  reason?: string | null;
  reason_ar?: string | null;
  notes?: string | null;
  lines: Array<{
    product_id: string;
    quantity: number;
    unit_price: number;
    tax_id?: string | null;
  }>;
}
