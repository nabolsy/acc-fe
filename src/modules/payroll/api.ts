import { apiClient } from '../../api/client';

const cr = { tokenKind: 'company' as const };
type Env<T> = { data: T };

export interface PayrollRun {
  id: string;
  company_id: string;
  branch_id: string | null;
  period: string;
  status: 'draft' | 'processed' | 'posted' | 'cancelled';
  gross_total: number | string;
  deductions_total: number | string;
  tax_total: number | string;
  social_insurance_total: number | string;
  net_total: number | string;
  employee_count: number;
  journal_entry_id: string | null;
  processed_at: string | null;
  posted_at: string | null;
  payslips?: Payslip[];
}

export interface Payslip {
  id: string;
  payroll_run_id: string;
  employee_id: string;
  period: string;
  base_salary: number | string;
  housing_allowance: number | string;
  transport_allowance: number | string;
  other_allowances: number | string;
  overtime_pay: number | string;
  gross_pay: number | string;
  income_tax: number | string;
  social_insurance_employee: number | string;
  social_insurance_employer: number | string;
  other_deductions: number | string;
  total_deductions: number | string;
  net_pay: number | string;
  eosb_accrual: number | string;
  working_days: number;
  absent_days: number;
  overtime_hours: number | string;
  breakdown: Record<string, unknown> | null;
  payment_status: 'pending' | 'paid';
  employee?: { id: string; name: string; name_ar: string; employee_number: string; position?: string };
}

export const payrollApi = {
  list: async (params: { status?: string; year?: number; branch_id?: string } = {}) => {
    const { data } = await apiClient.get<Env<PayrollRun[]>>('/payroll-runs', { ...cr, params });
    return data.data;
  },
  show: async (id: string) => {
    const { data } = await apiClient.get<Env<PayrollRun>>(`/payroll-runs/${id}`, cr);
    return data.data;
  },
  process: async (period: string, branchId?: string) => {
    const { data } = await apiClient.post<Env<PayrollRun>>('/payroll-runs/process',
      { period, branch_id: branchId }, cr);
    return data.data;
  },
  post: async (id: string) => {
    const { data } = await apiClient.post<Env<PayrollRun>>(`/payroll-runs/${id}/post`, {}, cr);
    return data.data;
  },
  cancel: async (id: string) => {
    const { data } = await apiClient.patch<Env<PayrollRun>>(`/payroll-runs/${id}/cancel`, {}, cr);
    return data.data;
  },
};

export interface LeaveType {
  id: string;
  code: string;
  name: string;
  name_ar: string;
  annual_days_allowed: number;
  is_paid: boolean;
  accrue_monthly: boolean;
  carry_forward: boolean;
  max_carry_forward_days: number;
  is_active: boolean;
}

export interface LeaveRequest {
  id: string;
  company_id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  days_requested: number | string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reason: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  employee?: { id: string; name: string; name_ar: string; employee_number: string };
  leave_type?: { id: string; code: string; name: string; name_ar: string };
}

export const leaveApi = {
  types: async () => {
    const { data } = await apiClient.get<Env<LeaveType[]>>('/leave-types', cr);
    return data.data;
  },
  createType: async (p: Partial<LeaveType>) =>
    (await apiClient.post<Env<LeaveType>>('/leave-types', p, cr)).data.data,
  list: async (params: { status?: string; employee_id?: string; leave_type_id?: string } = {}) => {
    const { data } = await apiClient.get<{ data: { data: LeaveRequest[] } }>('/leaves', { ...cr, params });
    return data.data.data ?? [];
  },
  submit: async (p: Partial<LeaveRequest>) =>
    (await apiClient.post<Env<LeaveRequest>>('/leaves', p, cr)).data.data,
  approve: async (id: string) =>
    (await apiClient.post<Env<LeaveRequest>>(`/leaves/${id}/approve`, {}, cr)).data.data,
  reject: async (id: string, reason: string) =>
    (await apiClient.post<Env<LeaveRequest>>(`/leaves/${id}/reject`,
      { rejection_reason: reason }, cr)).data.data,
  accrueMonthly: async () =>
    (await apiClient.post<Env<{ accrued_rows: number }>>('/leaves/accrue-monthly', {}, cr)).data.data,
  balancesFor: async (employeeId: string, year?: number) => {
    const { data } = await apiClient.get<Env<Array<{
      id: string; year: number;
      accrued_days: number | string;
      used_days: number | string;
      carried_forward_days: number | string;
      leave_type: { code: string; name: string; name_ar: string };
    }>>>(`/leaves/balances/${employeeId}`, { ...cr, params: year ? { year } : {} });
    return data.data;
  },
};

export interface AttendanceRecord {
  id: string;
  company_id: string;
  employee_id: string;
  attendance_date: string;
  shift: 'morning' | 'afternoon' | 'night';
  check_in: string | null;
  check_out: string | null;
  hours_worked: number | string;
  overtime_hours: number | string;
  late_minutes: number;
  status: 'present' | 'absent' | 'half_day' | 'on_leave' | 'holiday';
  notes: string | null;
  employee?: { id: string; name: string; name_ar: string; employee_number: string };
}

export const attendanceApi = {
  list: async (params: { employee_id?: string; from?: string; to?: string; status?: string } = {}) => {
    const { data } = await apiClient.get<{ data: { data: AttendanceRecord[] } }>('/attendance', { ...cr, params });
    return data.data.data ?? [];
  },
  upsert: async (p: Partial<AttendanceRecord>) =>
    (await apiClient.post<Env<AttendanceRecord>>('/attendance', p, cr)).data.data,
  markAllPresent: async (date: string, branchId?: string) =>
    (await apiClient.post<Env<{ marked: number }>>('/attendance/mark-all-present',
      { attendance_date: date, branch_id: branchId }, cr)).data.data,
};

export interface EosbPreview {
  amount: number;
  years_of_service: number;
  country: string;
  breakdown: Record<string, unknown>;
}

export const eosbApi = {
  preview: async (employeeId: string, terminationDate: string) => {
    const { data } = await apiClient.get<Env<EosbPreview>>(
      `/eosb/preview/${employeeId}`, { ...cr, params: { termination_date: terminationDate } });
    return data.data;
  },
};
