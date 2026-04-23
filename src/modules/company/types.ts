export interface CompanyProfile {
  id: string;
  name: string;
  name_ar: string;
  logo_url: string | null;
  address: string | null;
  address_ar: string | null;
  country_id: string | null;
  city_id: string | null;
  district_id: string | null;
  phone: string | null;
  email: string | null;
  tax_number: string | null;
  currency: string;
  fiscal_year_start: string;
  subscription: {
    plan: string;
    expires_at: string | null;
    max_branches: number;
    max_users: number;
  };
  is_active: boolean;
  updated_at: string | null;
}

export type UpdateProfilePayload = Partial<
  Pick<
    CompanyProfile,
    'name' | 'name_ar' | 'logo_url' | 'address' | 'address_ar'
    | 'country_id' | 'city_id' | 'district_id'
    | 'phone' | 'email' | 'tax_number'
  >
>;

export interface UpdateSettingsPayload {
  currency?: string;
  fiscal_year_start?: string;
}
