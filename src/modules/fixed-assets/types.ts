export type FixedAssetStatus = 'draft' | 'active' | 'fully_depreciated' | 'disposed';
export type FixedAssetCategory =
  | 'buildings' | 'vehicles' | 'machinery' | 'equipment'
  | 'computers' | 'furniture' | 'other';
export type DepreciationMethod = 'straight_line' | 'double_declining';

export interface FixedAssetSchedule {
  id: string;
  fixed_asset_id: string;
  period: string;
  planned_amount: number;
  posted_amount: number | null;
  journal_entry_id: string | null;
  posted_at: string | null;
}

export interface FixedAsset {
  id: string;
  branch_id: string;
  asset_code: string;
  name: string;
  name_ar: string;
  description: string | null;
  category: FixedAssetCategory;
  purchase_date: string;
  purchase_cost: number;
  salvage_value: number;
  useful_life_months: number;
  depreciation_method: DepreciationMethod;
  asset_account_id: string | null;
  accumulated_depreciation_account_id: string | null;
  depreciation_expense_account_id: string | null;
  asset_account?: { id: string; code: string; name: string } | null;
  accumulated_depreciation_account?: { id: string; code: string; name: string } | null;
  depreciation_expense_account?: { id: string; code: string; name: string } | null;
  status: FixedAssetStatus;
  activation_date: string | null;
  disposal_date: string | null;
  disposal_amount: number | null;
  accumulated_depreciation: number;
  notes: string | null;
  schedules?: FixedAssetSchedule[];
  created_at: string | null;
}

export interface StoreFixedAssetPayload {
  asset_code?: string;
  name: string;
  name_ar: string;
  description?: string | null;
  category: FixedAssetCategory;
  purchase_date: string;
  purchase_cost: number;
  salvage_value?: number;
  useful_life_months: number;
  depreciation_method?: DepreciationMethod;
  asset_account_id?: string | null;
  accumulated_depreciation_account_id?: string | null;
  depreciation_expense_account_id?: string | null;
  notes?: string | null;
}
