export type UserRole =
  | 'company_admin'
  | 'branch_manager'
  | 'accountant'
  | 'sales'
  | 'purchasing'
  | 'warehouse'
  | 'production'
  | 'viewer';

export interface AuthUser {
  id: string;
  company_id: string;
  name: string;
  name_ar: string | null;
  email: string;
  role: UserRole;
  allowed_branches: string[];
  preferred_language: 'ar' | 'en';
  preferred_theme: 'light' | 'dark';
  is_active: boolean;
  last_login_at: string | null;
}

export interface AuthCompany {
  id: string;
  name: string;
  name_ar: string;
  logo_url: string | null;
  currency: string;
  fiscal_year_start: string;
  subscription_plan: 'trial' | 'basic' | 'professional' | 'enterprise';
}

export interface AllowedBranch {
  id: string;
  name: string;
  name_ar: string;
  is_main: boolean;
  is_active?: boolean;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
  company: AuthCompany;
  allowed_branches: AllowedBranch[];
  selected_branch_id: string | null;
}

/**
 * /auth/me — the backend replaces the plain UUID list from UserResource
 * with the hydrated branch objects (more useful for the layout). So this
 * response type overrides `allowed_branches` rather than widening AuthUser.
 */
export interface MeResponse extends Omit<AuthUser, 'allowed_branches'> {
  selected_branch_id: string | null;
  allowed_branches: AllowedBranch[];
}

export interface RefreshResponse {
  token: string;
  selected_branch_id: string | null;
  user: AuthUser;
}

export interface SwitchBranchResponse {
  selected_branch_id: string | null;
  user: AuthUser;
}

export interface UpdateProfilePayload {
  name?: string;
  name_ar?: string | null;
  preferred_language?: 'ar' | 'en';
  preferred_theme?: 'light' | 'dark';
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

export interface StoreUserPayload {
  name: string;
  name_ar?: string | null;
  email: string;
  password: string;
  role: UserRole;
  allowed_branches: string[];
  preferred_language?: 'ar' | 'en';
  preferred_theme?: 'light' | 'dark';
}

export type UpdateUserPayload = Partial<
  Omit<StoreUserPayload, 'email' | 'password'> & {
    email: string;
    password: string;
    is_active: boolean;
  }
>;

export interface UserListFilters {
  search?: string;
  role?: UserRole | '';
  status?: 'true' | 'false' | '';
  page?: number;
  per_page?: number;
  sort?: string;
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
