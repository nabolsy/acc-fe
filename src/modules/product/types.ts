export type ProductType = 'storable' | 'consumable' | 'service';
export type ValuationMethod = 'fifo' | 'avco' | 'standard';
export type UnitCategory = 'weight' | 'volume' | 'length' | 'quantity' | 'time';
export type TaxType = 'inclusive' | 'exclusive';

export interface ProductCategory {
  id: string;
  name: string;
  name_ar: string;
  color: string;
  is_active: boolean;
  created_at: string | null;
}

export interface Tax {
  id: string;
  name: string;
  name_ar: string;
  rate: number;
  type: TaxType;
  is_active: boolean;
}

export interface UnitOfMeasure {
  id: string;
  name: string;
  name_ar: string;
  abbreviation: string;
  category: UnitCategory;
  is_active: boolean;
}

export interface Product {
  id: string;
  name: string;
  name_ar: string;
  sku: string;
  barcode: string | null;
  category_id: string | null;
  category?: {
    id: string;
    name: string;
    name_ar: string;
    color: string;
  } | null;
  type: ProductType;
  unit_of_measure_id: string | null;
  unit_of_measure?: { id: string; name: string; abbreviation: string } | null;
  purchase_price: number;
  sale_price: number;
  tax_id: string | null;
  tax?: { id: string; name: string; rate: number; type: TaxType } | null;
  valuation_method: ValuationMethod;
  reorder_point: number;
  reorder_quantity: number;
  image_url: string | null;
  description: string | null;
  description_ar: string | null;
  is_active: boolean;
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

export interface ProductFilters {
  search?: string;
  category_id?: string | '';
  type?: ProductType | '';
  status?: 'true' | 'false' | '';
  sort?: string;
  page?: number;
  per_page?: number;
}

export type StoreProductPayload = {
  name: string;
  name_ar: string;
  sku: string;
  barcode?: string | null;
  category_id?: string | null;
  type: ProductType;
  unit_of_measure_id?: string | null;
  purchase_price: number;
  sale_price: number;
  tax_id?: string | null;
  valuation_method: ValuationMethod;
  reorder_point?: number;
  reorder_quantity?: number;
  image_url?: string | null;
  description?: string | null;
  description_ar?: string | null;
  is_active?: boolean;
};

export type UpdateProductPayload = Partial<StoreProductPayload>;

export type StoreCategoryPayload = {
  name: string;
  name_ar: string;
  color?: string;
  is_active?: boolean;
};

export type StoreTaxPayload = {
  name: string;
  name_ar: string;
  rate: number;
  type: TaxType;
  is_active?: boolean;
};

export type StoreUnitPayload = {
  name: string;
  name_ar: string;
  abbreviation: string;
  category: UnitCategory;
  is_active?: boolean;
};
