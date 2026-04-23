import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle, PackageCheck, Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  CardBody,
  DataTable,
  Select,
  useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { salesReturnApi } from '../api';
import { SalesReturnFormModal } from '../components/SalesReturnFormModal';
import type { SalesReturn, SalesReturnStatus, StoreSalesReturnPayload } from '../types';

const TONES: Record<SalesReturnStatus, 'neutral' | 'warning' | 'success'> = {
  draft: 'neutral', confirmed: 'warning', completed: 'success',
};

export const SalesReturnsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ status?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SalesReturn | null>(null);

  const query = useQuery({
    queryKey: ['sales-returns', filters],
    queryFn: () => salesReturnApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['sales-returns'] });
    await queryClient.invalidateQueries({ queryKey: ['stock-levels'] });
  };

  const save = useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: StoreSalesReturnPayload }) =>
      id ? salesReturnApi.update(id, payload) : salesReturnApi.create(payload),
    onSuccess: async () => { setOpen(false); setEditing(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'confirm' | 'complete' }) =>
      action === 'confirm' ? salesReturnApi.confirm(id) : salesReturnApi.complete(id),
    onSuccess: async () => { toast.success(t('erp.sr.updated')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.sr.transition_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => salesReturnApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.sr.deleted')); await invalidate(); },
  });

  const columns: DataTableColumn<SalesReturn>[] = [
    { key: 'return_number', header: t('erp.sr.list.number') },
    { key: 'customer', header: t('erp.sr.list.customer'),
      render: (r) => r.customer ? (language === 'ar' ? r.customer.name_ar || r.customer.name : r.customer.name) : '—' },
    { key: 'warehouse', header: t('erp.sr.list.warehouse'),
      render: (r) => r.warehouse ? (language === 'ar' ? r.warehouse.name_ar || r.warehouse.name : r.warehouse.name) : '—' },
    { key: 'return_date', header: t('erp.sr.list.date'), render: (r) => r.return_date ?? '—' },
    { key: 'grand_total', header: t('erp.sr.list.total'), align: 'end', numeric: true,
      render: (r) => r.grand_total.toFixed(2) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={TONES[r.status]}>{t(`erp.sr.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.sales_returns')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.sr.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.sr.list.any_status')}</option>
              <option value="draft">{t('erp.sr.status.draft')}</option>
              <option value="confirmed">{t('erp.sr.status.confirmed')}</option>
              <option value="completed">{t('erp.sr.status.completed')}</option>
            </Select>
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            rowKey={(r) => r.id}
            loading={query.isLoading}
            pagination={query.data?.meta}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
            exportFileName="sales-returns"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'confirm' })}
                    aria-label={t('erp.sr.actions.confirm')} title={t('erp.sr.actions.confirm')} />
                ) : null}
                {['draft', 'confirmed'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<PackageCheck className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.sr.confirm_complete'))) transition.mutate({ id: row.id, action: 'complete' }); }}
                    aria-label={t('erp.sr.actions.complete')} title={t('erp.sr.actions.complete')} />
                ) : null}
                {row.status === 'draft' ? (
                  <>
                    <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={async () => { const fresh = await salesReturnApi.show(row.id); setEditing(fresh); setOpen(true); }}
                      aria-label={t('common.edit')} />
                    <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => { if (window.confirm(t('erp.sr.confirm_delete', { number: row.return_number }))) remove.mutate(row.id); }}
                      aria-label={t('common.delete')} />
                  </>
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <SalesReturnFormModal
        open={open}
        initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync({ id: editing?.id, payload: p })}
        submitting={save.isPending}
      />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
