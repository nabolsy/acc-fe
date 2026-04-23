import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, Plus, X } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateInput,
  Input, Modal, SearchSelect, Select, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { employeeApi } from '../../employee/api';
import { leaveApi, type LeaveRequest } from '../api';

const STATUS_TONES: Record<LeaveRequest['status'], 'warning' | 'success' | 'danger' | 'neutral'> = {
  pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'neutral',
};

export const LeaveRequestsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const list = useQuery({
    queryKey: ['leaves', statusFilter],
    queryFn: () => leaveApi.list(statusFilter ? { status: statusFilter } : {}),
  });

  const approve = useMutation({
    mutationFn: (id: string) => leaveApi.approve(id),
    onSuccess: async () => { toast.success(t('erp.leave.approved')); await qc.invalidateQueries({ queryKey: ['leaves'] }); },
    onError: (e: unknown) => toast.error(
      (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      ?? t('common.save_failed', { defaultValue: 'Save failed' })),
  });
  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => leaveApi.reject(id, reason),
    onSuccess: async () => { toast.success(t('erp.leave.rejected')); await qc.invalidateQueries({ queryKey: ['leaves'] }); },
  });

  const columns: DataTableColumn<LeaveRequest>[] = [
    { key: 'employee', header: t('erp.leave.employee'),
      render: (r) => r.employee ? (language === 'ar' ? r.employee.name_ar : r.employee.name) : '—' },
    { key: 'leave_type', header: t('erp.leave.type'),
      render: (r) => r.leave_type ? (language === 'ar' ? r.leave_type.name_ar : r.leave_type.name) : '—' },
    { key: 'start_date', header: t('erp.leave.from'), render: (r) => r.start_date?.slice(0, 10) },
    { key: 'end_date', header: t('erp.leave.to'), render: (r) => r.end_date?.slice(0, 10) },
    { key: 'days_requested', header: t('erp.leave.days'), align: 'end', numeric: true },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.leave.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.leaves')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setFormOpen(true)}>
          {t('erp.leave.new_request')}
        </Button>
      </div>

      <Card><CardBody className="p-0">
        <div className="border-b border-border px-4 py-3">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">{t('erp.leave.any_status')}</option>
            <option value="pending">{t('erp.leave.status.pending')}</option>
            <option value="approved">{t('erp.leave.status.approved')}</option>
            <option value="rejected">{t('erp.leave.status.rejected')}</option>
          </Select>
        </div>
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(r) => r.id}
          loading={list.isLoading}
          exportFileName="leave-requests"
          actions={(row) => row.status === 'pending' ? (
            <>
              <Button variant="ghost" size="sm" icon={<Check className="h-3.5 w-3.5" />}
                onClick={() => { if (window.confirm(t('erp.leave.confirm_approve'))) approve.mutate(row.id); }}
                title={t('erp.leave.approve')} />
              <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                onClick={() => {
                  const reason = window.prompt(t('erp.leave.reject_reason_prompt'));
                  if (reason) reject.mutate({ id: row.id, reason });
                }}
                title={t('erp.leave.reject')} />
            </>
          ) : null}
        />
      </CardBody></Card>

      <RequestFormModal open={formOpen} onClose={() => setFormOpen(false)}
        onSaved={async () => { setFormOpen(false); await qc.invalidateQueries({ queryKey: ['leaves'] }); }} />
    </div>
  );
};

const RequestFormModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    employee_id: null as string | null,
    leave_type_id: null as string | null,
    start_date: today,
    end_date: today,
    reason: '',
  });

  const employees = useQuery({ queryKey: ['employees-list'], queryFn: () => employeeApi.list(), enabled: open });
  const types = useQuery({ queryKey: ['leave-types'], queryFn: () => leaveApi.types(), enabled: open });

  const empOpts = useMemo(
    () => (employees.data ?? []).map((e) => ({ value: e.id, label: `${e.employee_number} — ${e.name}` })),
    [employees.data],
  );
  const typeOpts = useMemo(
    () => (types.data ?? []).map((t) => ({ value: t.id, label: t.name })),
    [types.data],
  );

  const submit = useMutation({
    mutationFn: () => leaveApi.submit({
      employee_id: form.employee_id!,
      leave_type_id: form.leave_type_id!,
      start_date: form.start_date,
      end_date: form.end_date,
      reason: form.reason || undefined,
    }),
    onSuccess: () => { toast.success(t('erp.leave.submitted')); onSaved(); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed' })),
  });

  return (
    <Modal open={open} onClose={onClose} size="md" title={t('erp.leave.new_request')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={() => submit.mutate()} loading={submit.isPending}
          disabled={!form.employee_id || !form.leave_type_id}>{t('common.save')}</Button>
      </>}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <SearchSelect label={t('erp.leave.employee')} required value={form.employee_id}
          onChange={(v) => setForm({ ...form, employee_id: v })} options={empOpts} />
        <SearchSelect label={t('erp.leave.type')} required value={form.leave_type_id}
          onChange={(v) => setForm({ ...form, leave_type_id: v })} options={typeOpts} />
        <DateInput label={t('erp.leave.from')} required value={form.start_date}
          onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
        <DateInput label={t('erp.leave.to')} required value={form.end_date}
          onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
        <div className="sm:col-span-2">
          <Input label={t('erp.leave.reason')} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
      </div>
    </Modal>
  );
};
