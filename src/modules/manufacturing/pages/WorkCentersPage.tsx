import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  CardBody,
  DataTable,
  Input,
  Modal,
  Select,
  useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { useLanguage } from '../../../contexts/LanguageContext';
import { workCenterApi } from '../api';
import type { StoreWorkCenterPayload, WorkCenter } from '../types';

export const WorkCentersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data = [], isLoading } = useQuery({ queryKey: ['work-centers'], queryFn: workCenterApi.list });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WorkCenter | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['work-centers'] });

  const save = useMutation({
    mutationFn: (payload: StoreWorkCenterPayload) =>
      editing ? workCenterApi.update(editing.id, payload) : workCenterApi.create(payload),
    onSuccess: async () => { setOpen(false); setEditing(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const remove = useMutation({
    mutationFn: (id: string) => workCenterApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.work_center.deactivated')); await invalidate(); },
  });

  const allowed = useCompanyAuthStore((s) => s.allowedBranches);

  const columns: DataTableColumn<WorkCenter>[] = [
    { key: 'name', header: t('erp.work_center.list.name'), render: (r) => language === 'ar' ? r.name_ar || r.name : r.name },
    { key: 'capacity_per_hour', header: t('erp.work_center.list.capacity'), align: 'end', numeric: true,
      render: (r) => r.capacity_per_hour.toFixed(2) },
    { key: 'cost_per_hour', header: t('erp.work_center.list.cost'), align: 'end', numeric: true,
      render: (r) => r.cost_per_hour.toFixed(2) },
    { key: 'is_active', header: t('common.status'),
      render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? t('common.active') : t('common.inactive')}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.work_centers')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.work_center.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            rows={data}
            rowKey={(r) => r.id}
            loading={isLoading}
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            exportFileName="work-centers"
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(row); setOpen(true); }} aria-label={t('common.edit')} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  disabled={!row.is_active}
                  onClick={() => { if (window.confirm(t('erp.work_center.confirm_delete', { name: row.name }))) remove.mutate(row.id); }}
                  aria-label={t('common.delete')} />
              </>
            )}
          />
        </CardBody>
      </Card>

      <WorkCenterFormModal
        open={open}
        initial={editing}
        allowedBranches={allowed}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(payload) => save.mutateAsync(payload).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};

const WorkCenterFormModal = ({
  open, initial, onClose, onSubmit, submitting, allowedBranches,
}: {
  open: boolean;
  initial?: WorkCenter | null;
  onClose: () => void;
  onSubmit: (payload: StoreWorkCenterPayload) => Promise<void>;
  submitting?: boolean;
  allowedBranches: Array<{ id: string; name: string; name_ar: string; is_main?: boolean }>;
}) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const selectedBranchId = useCompanyAuthStore((s) => s.selectedBranchId);
  const allBranches = useCompanyAuthStore((s) => s.selectedBranchId === null);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [capacity, setCapacity] = useState(0);
  const [cost, setCost] = useState(0);
  const [branchId, setBranchId] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setNameAr(initial?.name_ar ?? '');
    setCapacity(initial?.capacity_per_hour ?? 0);
    setCost(initial?.cost_per_hour ?? 0);
    setBranchId(initial?.branch_id ?? selectedBranchId ?? allowedBranches[0]?.id ?? '');
  }, [open, initial, selectedBranchId, allowedBranches]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: StoreWorkCenterPayload = {
      name, name_ar: nameAr,
      capacity_per_hour: capacity,
      cost_per_hour: cost,
    };
    if (!initial) payload.branch_id = branchId;
    await onSubmit(payload);
  };

  return (
    <Modal open={open} onClose={onClose} size="md"
      title={initial ? t('erp.work_center.edit') : t('erp.work_center.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="wc-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="wc-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.work_center.form.name')} required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label={t('erp.work_center.form.name_ar')} required value={nameAr} onChange={(e) => setNameAr(e.target.value)} dir="rtl" />
        <Input label={t('erp.work_center.form.capacity')} type="number" step="0.0001" min={0} required
          value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
        <Input label={t('erp.work_center.form.cost')} type="number" step="0.0001" min={0} required
          value={cost} onChange={(e) => setCost(Number(e.target.value))} />
        {!initial && allBranches ? (
          <Select label={t('erp.work_center.form.branch')} required value={branchId}
            onChange={(e) => setBranchId(e.target.value)} className="sm:col-span-2">
            <option value="">—</option>
            {allowedBranches.map((b) => (<option key={b.id} value={b.id}>{language === 'ar' ? b.name_ar || b.name : b.name}</option>))}
          </Select>
        ) : null}
      </form>
    </Modal>
  );
};
