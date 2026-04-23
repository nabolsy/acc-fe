export type PaymentTerms = 'immediate' | 'net_15' | 'net_30' | 'net_60' | 'net_90';

export interface Vendor {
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
  notes: string | null;
  notes_ar: string | null;
  is_active: boolean;
  created_at: string | null;
}

export type POStatus = 'rfq' | 'confirmed' | 'received' | 'billed' | 'cancelled';
export type PoReceiptStatus = 'pending' | 'partial' | 'complete';
export type PoBillStatus = 'not_billed' | 'billed' | 'matched';

interface LineProduct {
  id: string;
  name: string;
  name_ar: string;
  sku: string;
  unit_abbreviation?: string | null;
}

export interface PurchaseOrderLine {
  id?: string;
  product_id: string;
  product?: LineProduct | null;
  description?: string | null;
  description_ar?: string | null;
  ordered_qty: number;
  received_qty: number;
  unit_price: number;
  tax_id: string | null;
  tax_rate?: number | null;
  tax_type?: 'inclusive' | 'exclusive' | null;
  tax_amount: number;
  discount_percent: number;
  line_total: number;
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  branch_id: string;
  vendor_id: string;
  vendor?: { id: string; name: string; name_ar: string } | null;
  status: POStatus;
  order_date: string | null;
  expected_delivery_date: string | null;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  receipt_status: PoReceiptStatus;
  bill_status: PoBillStatus;
  notes: string | null;
  notes_ar: string | null;
  lines_count?: number;
  lines?: PurchaseOrderLine[];
  created_at: string | null;
}

export type InvoiceStatus = 'draft' | 'confirmed' | 'paid' | 'cancelled';
export type InvoiceMatch = 'unmatched' | 'matched' | 'discrepancy';

export interface PurchaseInvoiceLine {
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

export interface PurchaseInvoice {
  id: string;
  invoice_number: string;
  branch_id: string;
  vendor_id: string;
  vendor?: { id: string; name: string; name_ar: string } | null;
  purchase_order_id: string | null;
  purchase_order?: { id: string; po_number: string } | null;
  status: InvoiceStatus;
  match_status: InvoiceMatch;
  invoice_date: string | null;
  due_date: string | null;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  amount_paid: number;
  amount_due: number;
  notes: string | null;
  notes_ar: string | null;
  lines?: PurchaseInvoiceLine[];
  created_at: string | null;
}

export interface MatchResult {
  match_status: InvoiceMatch;
  lines: Array<{
    product_id: string;
    ordered: number;
    received: number;
    billed: number;
    delta: number;
    matches: boolean;
  }>;
  invoice: { data: PurchaseInvoice };
}

export type ReturnStatus = 'draft' | 'confirmed' | 'completed';

export interface PurchaseReturnLine {
  id?: string;
  product_id: string;
  product?: LineProduct | null;
  quantity: number;
  unit_price: number;
  tax_id: string | null;
  tax_amount: number;
  line_total: number;
}

export interface PurchaseReturn {
  id: string;
  return_number: string;
  branch_id: string;
  vendor_id: string;
  vendor?: { id: string; name: string; name_ar: string } | null;
  purchase_invoice_id: string | null;
  purchase_invoice?: { id: string; invoice_number: string } | null;
  warehouse_id: string | null;
  warehouse?: { id: string; name: string; name_ar: string } | null;
  status: ReturnStatus;
  return_date: string | null;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  reason: string | null;
  reason_ar: string | null;
  notes: string | null;
  lines_count?: number;
  lines?: PurchaseReturnLine[];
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
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
}

export interface StoreVendorPayload {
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
  notes?: string | null;
  notes_ar?: string | null;
  is_active?: boolean;
}

export interface StorePOPayload {
  vendor_id: string;
  order_date?: string;
  expected_delivery_date?: string | null;
  notes?: string | null;
  notes_ar?: string | null;
  lines: Array<{
    product_id: string;
    ordered_qty: number;
    unit_price: number;
    tax_id?: string | null;
    discount_percent?: number;
    description?: string | null;
  }>;
}

export type UpdatePOPayload = Partial<StorePOPayload>;

export interface ReceivePOPayload {
  warehouse_id: string;
  lines: Array<{ line_id: string; received_qty: number }>;
}

export interface StoreInvoicePayload {
  vendor_id: string;
  purchase_order_id?: string | null;
  invoice_date?: string;
  due_date?: string;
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

export type UpdateInvoicePayload = Partial<StoreInvoicePayload>;

export interface StoreReturnPayload {
  vendor_id: string;
  purchase_invoice_id?: string | null;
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

export type UpdateReturnPayload = Partial<StoreReturnPayload>;
