import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Archive, Calendar, CheckCircle, Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, Input, Modal, Select, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { FixedAssetFormModal } from '../components/FixedAssetFormModal';
import { DisposeAssetModal } from '../components/DisposeAssetModal';
import { fixedAssetApi } from '../api';
import type { FixedAsset, FixedAssetStatus } from '../types';

const STATUS_TONES: Record<FixedAssetStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  draft: 'neutral',
  active: 'info',
  fully_depreciated: 'success',
  disposed: 'danger',
};

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const FixedAssetsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();

  const [filters, setFilters] = useState<Record<string, unknown>>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FixedAsset | null>(null);
  const [disposeOpen, setDisposeOpen] = useState<FixedAsset | null>(null);
  const [runOpen, setRunOpen] = useState(false);

  const q = useQuery({
    queryKey: ['fixed-assets', filters],
    queryFn: () => fixedAssetApi.list(filters),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['fixed-assets'] });

  const save = useMutation({
    mutationFn: async (p: Parameters<typeof fixedAssetApi.create>[0]) =>
      editing ? fixedAssetApi.update(editing.id, p) : fixedAssetApi.create(p),
    onSuccess: async () => {
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      setOpen(false); setEditing(null); await invalidate();
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const activate = useMutation({
    mutationFn: (id: string) => fixedAssetApi.activate(id),
    onSuccess: async () => { toast.success(t('erp.fa.activated')); await invalidate(); },
    onError: () => toast.error(t('erp.fa.activate_failed')),
  });

  const dispose = useMutation({
    mutationFn: async ({ id, p }: { id: string; p: { disposal_date: string; proceeds: number } }) =>
      fixedAssetApi.dispose(id, p),
    onSuccess: async () => {
      toast.success(t('erp.fa.disposed'));
      setDisposeOpen(null); await invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => fixedAssetApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.fa.deleted')); await invalidate(); },
  });

  const columns: DataTableColumn<FixedAsset>[] = [
    { key: 'asset_code', header: t('erp.fa.list.code') },
    { key: 'name', header: t('erp.fa.list.name'),
      render: (r) => language === 'ar' ? r.name_ar || r.name : r.name },
    { key: 'category', header: t('erp.fa.list.category'),
      render: (r) => <Badge tone="neutral">{t(`erp.fa.category.${r.category}`)}</Badge> },
    { key: 'purchase_date', header: t('erp.fa.list.purchase_date'),
      render: (r) => r.purchase_date?.slice(0, 10) },
    { key: 'purchase_cost', header: t('erp.fa.list.cost'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.purchase_cost)) },
    { key: 'accumulated_depreciation', header: t('erp.fa.list.accum_depreciation'),
      align: 'end', numeric: true,
      render: (r) => fmt(Number(r.accumulated_depreciation)) },
    { key: 'book_value', header: t('erp.fa.list.book_value'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.purchase_cost) - Number(r.accumulated_depreciation)) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.fa.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.fixed_assets')}</h1>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Calendar className="h-4 w-4" />} onClick={() => setRunOpen(true)}>
            {t('erp.fa.run_depreciation')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
            {t('erp.fa.add')}
          </Button>
        </div>
      </div>

      <Card><CardBody className="p-0">
        <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
          <Select value={(filters.status as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined }))}>
            <option value="">{t('erp.fa.list.any_status')}</option>
            <option value="draft">{t('erp.fa.status.draft')}</option>
            <option value="active">{t('erp.fa.status.active')}</option>
            <option value="fully_depreciated">{t('erp.fa.status.fully_depreciated')}</option>
            <option value="disposed">{t('erp.fa.status.disposed')}</option>
          </Select>
          <Select value={(filters.category as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value || undefined }))}>
            <option value="">{t('erp.fa.list.any_category')}</option>
            {['buildings','vehicles','machinery','equipment','computers','furniture','other'].map((c) => (
              <option key={c} value={c}>{t(`erp.fa.category.${c}`)}</option>
            ))}
          </Select>
        </div>

        <DataTable
          columns={columns}
          rows={q.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          exportFileName="fixed-assets"
          showBranchColumn branchIdAccessor={(r) => r.branch_id}
          actions={(row) => (
            <>
              {row.status === 'draft' ? (
                <>
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => activate.mutate(row.id)}
                    aria-label={t('erp.fa.actions.activate')} title={t('erp.fa.actions.activate')} />
                  <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => { setEditing(row); setOpen(true); }} aria-label={t('common.edit')} />
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.fa.confirm_delete', { code: row.asset_code }))) remove.mutate(row.id); }}
                    aria-label={t('common.delete')} />
                </>
              ) : null}
              {['active', 'fully_depreciated'].includes(row.status) ? (
                <Button variant="ghost" size="sm" icon={<Archive className="h-3.5 w-3.5" />}
                  onClick={() => setDisposeOpen(row)}
                  aria-label={t('erp.fa.actions.dispose')} title={t('erp.fa.actions.dispose')} />
              ) : null}
            </>
          )}
        />
      </CardBody></Card>

      <FixedAssetFormModal
        open={open} initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />

      <DisposeAssetModal
        asset={disposeOpen}
        onClose={() => setDisposeOpen(null)}
        onSubmit={(p) => dispose.mutateAsync({ id: disposeOpen!.id, p }).then(() => undefined)}
        submitting={dispose.isPending}
      />

      <RunDepreciationModal
        open={runOpen} onClose={() => setRunOpen(false)}
        onDone={invalidate}
      />
    </div>
  );
};

const RunDepreciationModal = ({
  open, onClose, onDone,
}: { open: boolean; onClose: () => void; onDone: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));

  const run = useMutation({
    mutationFn: () => fixedAssetApi.postDepreciation(period),
    onSuccess: async (d) => {
      toast.success(t('erp.fa.depreciation_posted', { count: d.posted_count, period: d.period }));
      onClose();
      await onDone();
    },
    onError: (e: unknown) => {
      const msg = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message : null;
      toast.error(msg ?? t('erp.fa.depreciation_failed'));
    },
  });

  return (
    <Modal open={open} onClose={onClose} size="sm" title={t('erp.fa.run_depreciation')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={() => run.mutate()} loading={run.isPending}>{t('erp.fa.post_for_period')}</Button>
      </>}
    >
      <div className="space-y-2">
        <p className="text-sm text-text-secondary">{t('erp.fa.run_depreciation_hint')}</p>
        <Input label={t('erp.fa.period')} type="month" required value={period}
          onChange={(e) => setPeriod(e.target.value)} />
      </div>
    </Modal>
  );
};
