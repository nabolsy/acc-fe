import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Button, Input, Modal, Select } from '../../../components/ui';
import { apiClient } from '../../../api/client';
import type { Department, Shift, StoreEmployeePayload } from '../types';
import { GeographyFields } from '../../geography/components/GeographyFields';
import { PhoneInput } from '../../geography/components/PhoneInput';

const DEPARTMENTS: Department[] = ['production', 'warehouse', 'sales', 'accounting', 'management', 'other'];
const SHIFTS: Shift[] = ['morning', 'afternoon', 'night'];

interface WorkCenter { id: string; name: string; name_ar: string; }

export const EmployeeFormModal = ({
  open, onClose, onSubmit, submitting,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreEmployeePayload) => Promise<void>;
  submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState<StoreEmployeePayload>({
    name: '', name_ar: '', email: null, phone: null,
    position: '', position_ar: '', department: 'production',
    assigned_work_center_id: null, shift: 'morning', hire_date: today,
    country_id: null, city_id: null, district_id: null,
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      name: '', name_ar: '', email: null, phone: null,
      position: '', position_ar: '', department: 'production',
      assigned_work_center_id: null, shift: 'morning', hire_date: today,
      country_id: null, city_id: null, district_id: null,
    });
  }, [open]);  // eslint-disable-line react-hooks/exhaustive-deps

  const workCenters = useQuery({
    queryKey: ['work-centers-for-employee'],
    queryFn: async () => (await apiClient.get<{ data: WorkCenter[] }>('/work-centers', {
      tokenKind: 'company', params: { active: 'true' },
    })).data.data,
    enabled: open,
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      email: form.email || null,
      phone: form.phone || null,
      assigned_work_center_id: form.assigned_work_center_id || null,
    });
  };

  const set = <K extends keyof StoreEmployeePayload>(key: K, value: StoreEmployeePayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('erp.employee.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="emp-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="emp-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('erp.employee.form.name')} required value={form.name}
            onChange={(e) => set('name', e.target.value)} />
          <Input label={t('erp.employee.form.name_ar')} required dir="rtl" value={form.name_ar}
            onChange={(e) => set('name_ar', e.target.value)} />
          <Input label={t('erp.employee.form.email')} type="email" value={form.email ?? ''}
            onChange={(e) => set('email', e.target.value || null)} />
          <PhoneInput
            label={t('erp.employee.form.phone')}
            value={form.phone ?? null}
            onChange={(e164) => set('phone', e164)}
            countryId={form.country_id ?? null}
            onCountryChange={(id) => set('country_id', id)}
          />
          <Input label={t('erp.employee.form.position')} required value={form.position}
            onChange={(e) => set('position', e.target.value)} />
          <Input label={t('erp.employee.form.position_ar')} required dir="rtl" value={form.position_ar}
            onChange={(e) => set('position_ar', e.target.value)} />
          <Select label={t('erp.employee.form.department')} required value={form.department}
            onChange={(e) => set('department', e.target.value as Department)}>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{t(`erp.employee.department.${d}`)}</option>)}
          </Select>
          <Select label={t('erp.employee.form.work_center')} value={form.assigned_work_center_id ?? ''}
            onChange={(e) => set('assigned_work_center_id', e.target.value || null)}>
            <option value="">—</option>
            {(workCenters.data ?? []).map((wc) => <option key={wc.id} value={wc.id}>{wc.name}</option>)}
          </Select>
          <Select label={t('erp.employee.form.shift')} required value={form.shift}
            onChange={(e) => set('shift', e.target.value as Shift)}>
            {SHIFTS.map((s) => <option key={s} value={s}>{t(`erp.employee.shift.${s}`)}</option>)}
          </Select>
          <Input label={t('erp.employee.form.hire_date')} type="date" required value={form.hire_date}
            onChange={(e) => set('hire_date', e.target.value)} />
        </div>

        <GeographyFields
          value={{
            country_id: form.country_id ?? null,
            city_id: form.city_id ?? null,
            district_id: form.district_id ?? null,
          }}
          onChange={(next) => setForm((prev) => ({ ...prev, ...next }))}
        />
      </form>
    </Modal>
  );
};
