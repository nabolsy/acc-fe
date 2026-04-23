export interface Warehouse {
  id: string;
  branch_id: string;
  name: string;
  name_ar: string;
  address: string | null;
  address_ar: string | null;
  is_active: boolean;
  stock_total_value?: number;
  product_count?: number;
  created_at: string | null;
}

export interface StockLevel {
  id: string;
  branch_id: string;
  product_id: string;
  warehouse_id: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  quantity_available: number;
  total_value: number;
  last_updated_at: string | null;
  product?: {
    id: string;
    name: string;
    name_ar: string;
    sku: string;
    purchase_price: number;
  } | null;
  warehouse?: {
    id: string;
    name: string;
    name_ar: string;
    branch_id: string;
  } | null;
}

export interface ValuationSummary {
  total_value: number;
  total_on_hand: number;
  by_warehouse: Array<{
    warehouse_id: string;
    warehouse_name: string;
    total_value: number;
    total_on_hand: number;
  }>;
}

export type StockTransferStatus = 'draft' | 'in_transit' | 'completed' | 'cancelled';

export interface StockTransferLine {
  id?: string;
  product_id: string;
  quantity: number;
  lot_number?: string | null;
  serial_number?: string | null;
  product?: {
    id: string;
    name: string;
    name_ar: string;
    sku: string;
    unit_abbreviation: string | null;
  } | null;
}

export interface StockTransfer {
  id: string;
  transfer_number: string;
  branch_id: string;
  destination_branch_id: string;
  source_warehouse_id: string;
  destination_warehouse_id: string;
  status: StockTransferStatus;
  transfer_date: string | null;
  notes: string | null;
  notes_ar: string | null;
  lines_count?: number;
  source_warehouse?: {
    id: string;
    name: string;
    name_ar: string;
    branch_id: string;
  } | null;
  destination_warehouse?: {
    id: string;
    name: string;
    name_ar: string;
    branch_id: string;
  } | null;
  lines?: StockTransferLine[];
  created_at: string | null;
}

export interface StockTransferFilters {
  search?: string;
  status?: StockTransferStatus | '';
  branch_id?: string | '';
  sort?: string;
  page?: number;
  per_page?: number;
}

export interface StoreStockTransferPayload {
  source_warehouse_id: string;
  destination_warehouse_id: string;
  transfer_date?: string;
  notes?: string | null;
  notes_ar?: string | null;
  lines: Array<{
    product_id: string;
    quantity: number;
    lot_number?: string | null;
    serial_number?: string | null;
  }>;
}

export type UpdateStockTransferPayload = Partial<StoreStockTransferPayload>;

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
