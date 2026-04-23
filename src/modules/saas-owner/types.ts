export type SubscriptionPlan = 'trial' | 'basic' | 'professional' | 'enterprise';

export interface SaasOwnerProfile {
  id: string;
  name: string;
  email: string;
  last_login_at?: string | null;
}

export interface CompanySummary {
  id: string;
  name: string;
  name_ar: string;
  logo_url: string | null;
  address: string | null;
  address_ar: string | null;
  phone: string | null;
  email: string | null;
  tax_number: string | null;
  currency: string;
  fiscal_year_start: string;
  subscription: {
    plan: SubscriptionPlan;
    plan_label: string;
    price_monthly: number;
    expires_at: string | null;
    is_expired: boolean;
    days_remaining: number | null;
  };
  limits: {
    max_branches: number;
    max_users: number;
  };
  branches_count?: number;
  users_count?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompanyDetail extends CompanySummary {
  branches: Array<{
    id: string;
    name: string;
    name_ar: string;
    address: string | null;
    phone: string | null;
    is_main: boolean;
    is_active: boolean;
  }>;
  admins: Array<{
    id: string;
    name: string;
    email: string;
    is_active: boolean;
    last_login_at: string | null;
  }>;
}

export interface CompanyUsage {
  company_id: string;
  branches: { used: number; max: number; remaining: number };
  users: { used: number; max: number; remaining: number };
  active_users: number;
  inactive_users: number;
  subscription: {
    plan: SubscriptionPlan | null;
    expires_at: string | null;
    days_remaining: number | null;
  };
}

export interface DashboardSnapshot {
  totals: {
    companies: number;
    companies_active: number;
    companies_inactive: number;
    users_total: number;
    users_active: number;
    expiring_soon: number;
    monthly_recurring_revenue: number;
  };
  companies_by_plan: Array<{
    plan: SubscriptionPlan;
    label: string;
    count: number;
    price_monthly: number;
  }>;
  monthly_revenue: Array<{ month: string; label: string; revenue: number }>;
  expiring_soon: Array<{
    id: string;
    name: string;
    name_ar: string;
    plan: SubscriptionPlan;
    expires_at: string | null;
    days_remaining: number | null;
  }>;
  recently_registered: Array<{
    id: string;
    name: string;
    name_ar: string;
    plan: SubscriptionPlan;
    branches_count: number;
    users_count: number;
    is_active: boolean;
    created_at: string;
  }>;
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

export interface CompanyFilters {
  search?: string;
  plan?: SubscriptionPlan | '';
  status?: 'true' | 'false' | '';
  sort?: string;
  per_page?: number;
  page?: number;
}

export interface CreateCompanyPayload {
  name: string;
  name_ar: string;
  logo_url?: string | null;
  address?: string | null;
  address_ar?: string | null;
  phone?: string | null;
  email?: string | null;
  tax_number?: string | null;
  currency?: string;
  fiscal_year_start?: string;
  subscription_plan: SubscriptionPlan;
  subscription_duration_days?: number;
  max_branches?: number;
  max_users?: number;
  admin_name: string;
  admin_name_ar?: string;
  admin_email: string;
  admin_password: string;
}

export type UpdateCompanyPayload = Partial<
  Pick<
    CompanySummary,
    | 'name'
    | 'name_ar'
    | 'logo_url'
    | 'address'
    | 'address_ar'
    | 'phone'
    | 'email'
    | 'tax_number'
    | 'currency'
    | 'fiscal_year_start'
    | 'is_active'
  >
> & {
  subscription_plan?: SubscriptionPlan;
  max_branches?: number;
  max_users?: number;
};

export interface ExtendSubscriptionPayload {
  days?: number;
  until?: string;
  new_plan?: SubscriptionPlan;
}
