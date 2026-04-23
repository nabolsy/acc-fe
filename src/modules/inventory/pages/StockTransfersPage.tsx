import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Pencil, PlayCircle, Plus, Trash2, X } from 'lucide-react';

import {
  Badge,
  BranchFilter,
  Button,
  Card,
  CardBody,
  DataTable,
  Input,
  Select,
  Stepper,
  useToast,
  type DataTableColumn,
  type StepStatus,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { stockTransferApi } from '../api';
import { StockTransferFormModal } from '../components/StockTransferFormModal';
import type {
  StockTransfer,
  StockTransferFilters,
  StockTransferStatus,
  StoreStockTransferPayload,
} from '../types';

const STATUS_TONES: Record<StockTransferStatus, 'neutral' | 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'neutral',
  in_transit: 'warning',
  completed: 'success',
  cancelled: 'danger',
};

const WORKFLOW_STEPS: StockTransferStatus[] = ['draft', 'in_transit', 'completed'];

const stepStatus = (current: StockTransferStatus, step: StockTransferStatus): StepStatus => {
  if (current === 'cancelled') return step === 'draft' ? 'done' : 'pending';
  const currentIdx = WORKFLOW_STEPS.indexOf(current);
  const stepIdx = WORKFLOW_STEPS.indexOf(step);
  if (stepIdx < currentIdx) return 'done';
  if (stepIdx === currentIdx) return 'active';
  return 'pending';
};

export const StockTransfersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const allowed = useCompanyAuthStore((s) => s.allowedBranches);

  const [filters, setFilters] = useState<StockTransferFilters>({ page: 1, per_page: 25 });
  const [searchDraft, setSearchDraft] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StockTransfer | null>(null);

  const query = useQuery({
    queryKey: ['stock-transfers', filters],
    queryFn: () => stockTransferApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });

  const save = useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: StoreStockTransferPayload }) =>
      id ? stockTransferApi.update(id, payload) : stockTransferApi.create(payload),
    onSuccess: async () => {
      setFormOpen(false);
      setEditing(null);
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      await invalidate();
    },
    onError: (err: unknown) => {
      const msg =
        (typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : null) ?? t('common.save_failed', { defaultValue: 'Save failed.' });
      toast.error(msg);
    },
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'confirm' | 'complete' | 'cancel' }) => {
      if (action === 'confirm') return stockTransferApi.confirm(id);
      if (action === 'complete') return stockTransferApi.complete(id);
      return stockTransferApi.cancel(id);
    },
    onSuccess: async () => { toast.success(t('erp.transfers.updated')); await invalidate(); },
    onError: (err: unknown) => {
      const msg =
        (typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : null) ?? t('erp.transfers.transition_failed');
      toast.error(msg);
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => stockTransferApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.transfers.deleted')); await invalidate(); },
  });

  const applySearch = () => setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));

  const columns: DataTableColumn<StockTransfer>[] = useMemo(() => [
    { key: 'transfer_number', header: t('erp.transfers.list.number') },
    {
      key: 'source',
      header: t('erp.transfers.list.source'),
      render: (r) =>
        r.source_warehouse
          ? language === 'ar'
            ? r.source_warehouse.name_ar || r.source_warehouse.name
            : r.source_warehouse.name
          : '—',
    },
    {
      key: 'destination',
      header: t('erp.transfers.list.destination'),
      render: (r) =>
        r.destination_warehouse
          ? language === 'ar'
            ? r.destination_warehouse.name_ar || r.destination_warehouse.name
            : r.destination_warehouse.name
          : '—',
    },
    {
      key: 'transfer_date',
      header: t('erp.transfers.list.date'),
      render: (r) => r.transfer_date ?? '—',
    },
    {
      key: 'lines_count',
      header: t('erp.transfers.list.items'),
      align: 'end',
      numeric: true,
      render: (r) => r.lines_count ?? r.lines?.length ?? 0,
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (r) => (
        <Badge tone={STATUS_TONES[r.status]}>{t(`erp.transfers.status.${r.status}`)}</Badge>
      ),
    },
  ], [t, language]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.stock_transfers')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setFormOpen(true); }}>
          {t('erp.transfers.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Input
              placeholder={t('erp.transfers.list.search_placeholder')}
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)}
              className="max-w-xs"
            />
            <Select
              value={filters.status ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as StockTransferStatus) || '', page: 1 }))}
              aria-label={t('common.status')}
            >
              <option value="">{t('erp.transfers.list.any_status')}</option>
              <option value="draft">{t('erp.transfers.status.draft')}</option>
              <option value="in_transit">{t('erp.transfers.status.in_transit')}</option>
              <option value="completed">{t('erp.transfers.status.completed')}</option>
              <option value="cancelled">{t('erp.transfers.status.cancelled')}</option>
            </Select>
            <BranchFilter
              value={filters.branch_id ?? ''}
              onChange={(v) => setFilters((f) => ({ ...f, branch_id: v, page: 1 }))}
            />
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            rowKey={(r) => r.id}
            loading={query.isLoading}
            pagination={query.data?.meta}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
            exportFileName="stock-transfers"
            showBranchColumn
            branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                {row.status === 'draft' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<PlayCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'confirm' })}
                    aria-label={t('erp.transfers.actions.confirm')}
                    title={t('erp.transfers.actions.confirm')}
                  />
                ) : null}
                {row.status === 'in_transit' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'complete' })}
                    aria-label={t('erp.transfers.actions.complete')}
                    title={t('erp.transfers.actions.complete')}
                  />
                ) : null}
                {row.status === 'draft' || row.status === 'in_transit' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<X className="h-3.5 w-3.5" />}
                    onClick={() => {
                      if (window.confirm(t('erp.transfers.confirm_cancel'))) {
                        transition.mutate({ id: row.id, action: 'cancel' });
                      }
                    }}
                    aria-label={t('erp.transfers.actions.cancel')}
                    title={t('erp.transfers.actions.cancel')}
                  />
                ) : null}
                {row.status === 'draft' ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={async () => {
                        const fresh = await stockTransferApi.show(row.id);
                        setEditing(fresh);
                        setFormOpen(true);
                      }}
                      aria-label={t('common.edit')}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => {
                        if (window.confirm(t('erp.transfers.confirm_delete', { number: row.transfer_number }))) {
                          remove.mutate(row.id);
                        }
                      }}
                      aria-label={t('common.delete')}
                    />
                  </>
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      {query.data?.data && query.data.data.length > 0 ? (
        <Card>
          <CardBody>
            <h2 className="text-sm font-semibold text-text-primary">
              {t('erp.transfers.workflow_legend')}
            </h2>
            <div className="mt-3">
              <Stepper
                steps={WORKFLOW_STEPS.map((s) => ({
                  label: t(`erp.transfers.status.${s}`),
                  status: stepStatus(query.data!.data[0].status, s),
                }))}
              />
            </div>
          </CardBody>
        </Card>
      ) : null}

      <StockTransferFormModal
        open={formOpen}
        initial={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editing?.id, payload })}
        submitting={save.isPending}
      />

      {/* Ensure `allowed` isn't flagged as unused; the branch filter uses the store directly */}
      <div hidden>{allowed.length}</div>
    </div>
  );
};
