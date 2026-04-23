export interface BomLine {
  id?: string;
  product_id: string;
  product?: {
    id: string;
    name: string;
    name_ar: string;
    sku: string;
    unit_abbreviation?: string | null;
  } | null;
  quantity: number;
  unit_of_measure_id?: string | null;
  unit_abbreviation?: string | null;
}

export interface Bom {
  id: string;
  product_id: string;
  product?: { id: string; name: string; name_ar: string; sku: string } | null;
  name: string;
  name_ar: string;
  quantity: number;
  is_active: boolean;
  lines_count?: number;
  lines?: BomLine[];
  created_at: string | null;
}

export interface WorkCenter {
  id: string;
  branch_id: string;
  name: string;
  name_ar: string;
  capacity_per_hour: number;
  cost_per_hour: number;
  is_active: boolean;
  created_at: string | null;
}

export type ProductionStatus = 'draft' | 'confirmed' | 'in_progress' | 'done' | 'cancelled';

export interface ProductionOrderLine {
  id: string;
  product_id: string;
  product?: {
    id: string;
    name: string;
    name_ar: string;
    sku: string;
    unit_abbreviation?: string | null;
  } | null;
  required_qty: number;
  consumed_qty: number;
  unit_cost: number;
  lot_number?: string | null;
}

export type RoutingStatus = 'pending' | 'in_progress' | 'done';

export interface RoutingStep {
  id?: string;
  work_center_id: string;
  work_center?: {
    id: string;
    name: string;
    name_ar: string;
    cost_per_hour: number;
  } | null;
  sequence: number;
  operation_name: string;
  operation_name_ar?: string | null;
  planned_duration_hours: number;
  actual_duration_hours: number;
  assigned_employee_id?: string | null;
  status: RoutingStatus;
}

export interface ProductionOrder {
  id: string;
  order_number: string;
  branch_id: string;
  product_id: string;
  product?: {
    id: string;
    name: string;
    name_ar: string;
    sku: string;
    unit_abbreviation?: string | null;
  } | null;
  bom_id: string;
  bom?: { id: string; name: string; name_ar: string; quantity: number } | null;
  quantity: number;
  status: ProductionStatus;
  planned_start_date: string | null;
  planned_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  source_warehouse_id: string;
  destination_warehouse_id: string;
  source_warehouse?: { id: string; name: string; name_ar: string; branch_id: string } | null;
  destination_warehouse?: { id: string; name: string; name_ar: string; branch_id: string } | null;
  total_material_cost: number;
  total_labor_cost: number;
  total_overhead_cost: number;
  total_cost: number;
  notes: string | null;
  notes_ar: string | null;
  lines_count?: number;
  routing_count?: number;
  lines?: ProductionOrderLine[];
  routing?: RoutingStep[];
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

export interface StoreBomPayload {
  product_id: string;
  name: string;
  name_ar: string;
  quantity: number;
  is_active?: boolean;
  lines: Array<{
    product_id: string;
    quantity: number;
    unit_of_measure_id?: string | null;
  }>;
}

export interface StoreWorkCenterPayload {
  name: string;
  name_ar: string;
  capacity_per_hour: number;
  cost_per_hour: number;
  is_active?: boolean;
  branch_id?: string;
}

export interface StoreProductionOrderPayload {
  product_id: string;
  bom_id: string;
  quantity: number;
  source_warehouse_id: string;
  destination_warehouse_id: string;
  planned_start_date?: string | null;
  planned_end_date?: string | null;
  notes?: string | null;
  notes_ar?: string | null;
  routing?: Array<{
    work_center_id: string;
    sequence?: number;
    operation_name: string;
    operation_name_ar?: string | null;
    planned_duration_hours?: number;
  }>;
}

export interface ConsumeMaterialsPayload {
  lines: Array<{ line_id: string; consumed_qty: number; lot_number?: string }>;
}
