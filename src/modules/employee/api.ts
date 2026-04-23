import { apiClient } from '../../api/client';
import type { Employee, StoreEmployeePayload } from './types';

const cr = { tokenKind: 'company' as const };
type Env<T> = { data: T };

const clean = (o: object) =>
  Object.fromEntries(
    Object.entries(o as Record<string, unknown>).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null,
    ),
  );

export const employeeApi = {
  async list(filters: { search?: string; department?: string; branch_id?: string } = {}) {
    const { data } = await apiClient.get<Env<Employee[]>>('/employees', {
      ...cr, params: clean(filters),
    });
    return data.data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Env<Employee>>(`/employees/${id}`, cr);
    return data.data;
  },
  async create(payload: StoreEmployeePayload) {
    const { data } = await apiClient.post<Env<Employee>>('/employees', payload, cr);
    return data.data;
  },
  /** NO update or delete by design — module is append-only. */
};
