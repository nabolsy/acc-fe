export interface Branch {
  id: string;
  company_id: string;
  name: string;
  name_ar: string;
  address: string | null;
  address_ar: string | null;
  phone: string | null;
  is_main: boolean;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface BranchUsage {
  used: number;
  max: number;
  remaining: number;
}

export interface BranchListResponse {
  data: Branch[];
  usage: BranchUsage;
}

export interface StoreBranchPayload {
  name: string;
  name_ar: string;
  address?: string | null;
  address_ar?: string | null;
  phone?: string | null;
}

export type UpdateBranchPayload = Partial<StoreBranchPayload> & {
  is_active?: boolean;
};
