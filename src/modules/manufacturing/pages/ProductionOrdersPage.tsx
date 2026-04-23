import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle,
  FlaskConical,
  PackageOpen,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

import {
  Badge,
  BranchFilter,
  Button,
  Card,
  CardBody,
  DataTable,
  Select,
  useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { productionOrderApi } from '../api';
import { ConsumeMaterialsModal } from '../components/ConsumeMaterialsModal';
import { ProductionOrderFormModal } from '../components/ProductionOrderFormModal';
import type {
  ConsumeMaterialsPayload,
  ProductionOrder,
  ProductionStatus,
  StoreProductionOrderPayload,
} from '../types';

const STATUS_TONES: Record<ProductionStatus, 'neutral' | 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'neutral',
  confirmed: 'info',
  in_progress: 'warning',
  done: 'success',
  cancelled: 'danger',
};

export const ProductionOrdersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ status?: string; branch_id?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [formOpen, setFormOpen] = useState(false);
  const [consumeOrder, setConsumeOrder] = useState<ProductionOrder | null>(null);

  const query = useQuery({
    queryKey: ['production-orders', filters],
    queryFn: () => productionOrderApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['production-orders'] });
    await queryClient.invalidateQueries({ queryKey: ['stock-levels'] });
  };

  const create = useMutation({
    mutationFn: (payload: StoreProductionOrderPayload) => productionOrderApi.create(payload),
    onSuccess: async () => { setFormOpen(false); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'confirm' | 'start' | 'complete' | 'cancel' }) => {
      if (action === 'confirm') return productionOrderApi.confirm(id);
      if (action === 'start') return productionOrderApi.start(id);
      if (action === 'complete') return productionOrderApi.complete(id);
      return productionOrderApi.cancel(id);
    },
    onSuccess: async () => { toast.success(t('erp.production.updated')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.production.transition_failed')),
  });

  const consume = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ConsumeMaterialsPayload }) =>
      productionOrderApi.consume(id, payload),
    onSuccess: async () => { setConsumeOrder(null); toast.success(t('erp.production.consumed')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.production.consume_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => productionOrderApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.production.deleted')); await invalidate(); },
  });

  const columns: DataTableColumn<ProductionOrder>[] = [
    { key: 'order_number', header: t('erp.production.list.number') },
    { key: 'product', header: t('erp.production.list.product'),
      render: (r) => r.product ? `${r.product.sku} · ${language === 'ar' ? r.product.name_ar || r.product.name : r.product.name}` : '—' },
    { key: 'quantity', header: t('erp.production.list.quantity'), align: 'end', numeric: true,
      render: (r) => r.quantity.toFixed(2) },
    { key: 'planned_start_date', header: t('erp.production.list.planned_start'),
      render: (r) => r.planned_start_date ?? '—' },
    { key: 'total_cost', header: t('erp.production.list.total_cost'), align: 'end', numeric: true,
      render: (r) => r.total_cost.toFixed(2) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.production.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.production_orders')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setFormOpen(true)}>
          {t('erp.production.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.production.list.any_status')}</option>
              <option value="draft">{t('erp.production.status.draft')}</option>
              <option value="confirmed">{t('erp.production.status.confirmed')}</option>
              <option value="in_progress">{t('erp.production.status.in_progress')}</option>
              <option value="done">{t('erp.production.status.done')}</option>
              <option value="cancelled">{t('erp.production.status.cancelled')}</option>
            </Select>
            <BranchFilter value={filters.branch_id ?? ''} onChange={(v) => setFilters((f) => ({ ...f, branch_id: v || undefined, page: 1 }))} />
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            rowKey={(r) => r.id}
            loading={query.isLoading}
            pagination={query.data?.meta}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
            exportFileName="production-orders"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'confirm' })}
                    aria-label={t('erp.production.actions.confirm')} title={t('erp.production.actions.confirm')} />
                ) : null}
                {row.status === 'confirmed' ? (
                  <Button variant="ghost" size="sm" icon={<PlayCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'start' })}
                    aria-label={t('erp.production.actions.start')} title={t('erp.production.actions.start')} />
                ) : null}
                {['confirmed', 'in_progress'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<FlaskConical className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      const fresh = await productionOrderApi.show(row.id);
                      setConsumeOrder(fresh);
                    }}
                    aria-label={t('erp.production.actions.consume')} title={t('erp.production.actions.consume')} />
                ) : null}
                {['confirmed', 'in_progress'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<PackageOpen className="h-3.5 w-3.5" />}
                    onClick={() => {
                      if (window.confirm(t('erp.production.confirm_complete'))) {
                        transition.mutate({ id: row.id, action: 'complete' });
                      }
                    }}
                    aria-label={t('erp.production.actions.complete')} title={t('erp.production.actions.complete')} />
                ) : null}
                {['draft', 'confirmed', 'in_progress'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.production.confirm_cancel'))) transition.mutate({ id: row.id, action: 'cancel' }); }}
                    aria-label={t('erp.production.actions.cancel')} title={t('erp.production.actions.cancel')} />
                ) : null}
                {row.status === 'draft' ? (
                  <>
                    <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} disabled
                      aria-label={t('common.edit')}
                      title={t('erp.production.edit_phase_later', { defaultValue: 'Editing draft orders — later phase.' })} />
                    <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => { if (window.confirm(t('erp.production.confirm_delete', { order: row.order_number }))) remove.mutate(row.id); }}
                      aria-label={t('common.delete')} />
                  </>
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <ProductionOrderFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={(payload) => create.mutateAsync(payload)}
        submitting={create.isPending}
      />

      <ConsumeMaterialsModal
        open={!!consumeOrder}
        order={consumeOrder}
        onClose={() => setConsumeOrder(null)}
        onSubmit={(payload) => consumeOrder ? consume.mutateAsync({ id: consumeOrder.id, payload }) : Promise.resolve()}
        submitting={consume.isPending}
      />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
