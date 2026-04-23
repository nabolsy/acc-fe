export type Department = 'production' | 'warehouse' | 'sales' | 'accounting' | 'management' | 'other';
export type Shift = 'morning' | 'afternoon' | 'night';

export interface Employee {
  id: string;
  company_id: string;
  branch_id: string;
  employee_number: string;
  name: string;
  name_ar: string;
  email: string | null;
  phone: string | null;
  position: string;
  position_ar: string;
  department: Department;
  assigned_work_center_id: string | null;
  shift: Shift;
  hire_date: string;
  country_id: string | null;
  city_id: string | null;
  district_id: string | null;
  created_at: string | null;
  work_center?: { id: string; name: string; name_ar: string } | null;
  branch?: { id: string; name: string; name_ar: string } | null;
}

export interface StoreEmployeePayload {
  name: string;
  name_ar: string;
  email?: string | null;
  phone?: string | null;
  position: string;
  position_ar: string;
  department: Department;
  assigned_work_center_id?: string | null;
  shift: Shift;
  hire_date: string;
  country_id?: string | null;
  city_id?: string | null;
  district_id?: string | null;
}
