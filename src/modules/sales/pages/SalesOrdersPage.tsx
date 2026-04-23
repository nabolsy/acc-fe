import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle, FileText, Pencil, Plus, Send, Trash2, Truck, X,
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
import { salesOrderApi } from '../api';
import { DeliverGoodsModal } from '../components/DeliverGoodsModal';
import { SalesOrderFormModal } from '../components/SalesOrderFormModal';
import type {
  DeliverPayload,
  DeliveryStatus,
  InvoiceFlagStatus,
  SalesOrder,
  SalesOrderStatus,
  StoreSalesOrderPayload,
} from '../types';

const STATUS_TONES: Record<SalesOrderStatus, 'neutral' | 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'neutral',
  confirmed: 'info',
  delivered: 'warning',
  invoiced: 'success',
  cancelled: 'danger',
};
const DELIVERY_TONES: Record<DeliveryStatus, 'neutral' | 'warning' | 'success'> = {
  pending: 'neutral', partial: 'warning', complete: 'success',
};
const INVOICE_TONES: Record<InvoiceFlagStatus, 'neutral' | 'info' | 'success'> = {
  not_invoiced: 'neutral', invoiced: 'info', paid: 'success',
};

export const SalesOrdersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ status?: string; branch_id?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deliverOrder, setDeliverOrder] = useState<SalesOrder | null>(null);

  const query = useQuery({
    queryKey: ['sales-orders', filters],
    queryFn: () => salesOrderApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
    await queryClient.invalidateQueries({ queryKey: ['stock-levels'] });
  };

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StoreSalesOrderPayload }) =>
      id ? salesOrderApi.update(id, payload) : salesOrderApi.create(payload),
    onSuccess: async () => { setFormOpen(false); setEditingId(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'confirm' | 'cancel' }) =>
      action === 'confirm' ? salesOrderApi.confirm(id) : salesOrderApi.cancel(id),
    onSuccess: async () => { toast.success(t('erp.so.updated')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.update_failed', { defaultValue: 'Update failed.' })),
  });

  const deliver = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: DeliverPayload }) =>
      salesOrderApi.deliver(id, payload),
    onSuccess: async () => { setDeliverOrder(null); toast.success(t('erp.so.delivered')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.so.deliver_failed')),
  });

  const createInvoice = useMutation({
    mutationFn: (id: string) => salesOrderApi.createInvoice(id),
    onSuccess: async () => { toast.success(t('erp.so.invoice_created')); await invalidate(); await queryClient.invalidateQueries({ queryKey: ['sales-invoices'] }); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.so.invoice_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => salesOrderApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.so.deleted')); await invalidate(); },
  });

  const columns: DataTableColumn<SalesOrder>[] = [
    { key: 'order_number', header: t('erp.so.list.number'),
      render: (r) => <Link to={`/sales/orders/${r.id}`} className="text-accent-primary hover:underline">{r.order_number}</Link> },
    { key: 'customer', header: t('erp.so.list.customer'),
      render: (r) => r.customer ? (language === 'ar' ? r.customer.name_ar || r.customer.name : r.customer.name) : '—' },
    { key: 'order_date', header: t('erp.so.list.date'), render: (r) => r.order_date ?? '—' },
    { key: 'grand_total', header: t('erp.so.list.total'), align: 'end', numeric: true,
      render: (r) => r.grand_total.toFixed(2) },
    { key: 'delivery_status', header: t('erp.so.list.delivery'),
      render: (r) => <Badge tone={DELIVERY_TONES[r.delivery_status]}>{t(`erp.so.delivery.${r.delivery_status}`)}</Badge> },
    { key: 'invoice_status', header: t('erp.so.list.invoice'),
      render: (r) => <Badge tone={INVOICE_TONES[r.invoice_status]}>{t(`erp.so.invoice.${r.invoice_status}`)}</Badge> },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.so.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.sales_orders')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditingId(null); setFormOpen(true); }}>
          {t('erp.so.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.so.list.any_status')}</option>
              <option value="draft">{t('erp.so.status.draft')}</option>
              <option value="confirmed">{t('erp.so.status.confirmed')}</option>
              <option value="delivered">{t('erp.so.status.delivered')}</option>
              <option value="invoiced">{t('erp.so.status.invoiced')}</option>
              <option value="cancelled">{t('erp.so.status.cancelled')}</option>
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
            exportFileName="sales-orders"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<Send className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'confirm' })}
                    aria-label={t('erp.so.actions.confirm')} title={t('erp.so.actions.confirm')} />
                ) : null}
                {['confirmed', 'delivered'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<Truck className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      const fresh = await salesOrderApi.show(row.id);
                      setDeliverOrder(fresh);
                    }}
                    aria-label={t('erp.so.actions.deliver')} title={t('erp.so.actions.deliver')} />
                ) : null}
                {['confirmed', 'delivered'].includes(row.status) && row.invoice_status === 'not_invoiced' ? (
                  <Button variant="ghost" size="sm" icon={<FileText className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.so.confirm_create_invoice', { so: row.order_number }))) createInvoice.mutate(row.id); }}
                    aria-label={t('erp.so.actions.create_invoice')} title={t('erp.so.actions.create_invoice')} />
                ) : null}
                {['draft', 'confirmed'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.so.confirm_cancel'))) transition.mutate({ id: row.id, action: 'cancel' }); }}
                    aria-label={t('erp.so.actions.cancel')} title={t('erp.so.actions.cancel')} />
                ) : null}
                {row.status === 'draft' ? (
                  <>
                    <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => { setEditingId(row.id); setFormOpen(true); }} aria-label={t('common.edit')} />
                    <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => { if (window.confirm(t('erp.so.confirm_delete', { so: row.order_number }))) remove.mutate(row.id); }}
                      aria-label={t('common.delete')} />
                  </>
                ) : null}
                {row.status === 'confirmed' ? (
                  // Also show confirm icon when already confirmed? No — replaced with check for clarity.
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5 opacity-40" />} disabled aria-label="confirmed" />
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <SalesOrderFormModal
        open={formOpen}
        initialId={editingId}
        onClose={() => { setFormOpen(false); setEditingId(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editingId ?? undefined, payload })}
        submitting={save.isPending}
      />

      <DeliverGoodsModal
        open={!!deliverOrder}
        order={deliverOrder}
        onClose={() => setDeliverOrder(null)}
        onSubmit={(p) => deliverOrder ? deliver.mutateAsync({ id: deliverOrder.id, payload: p }) : Promise.resolve()}
        submitting={deliver.isPending}
      />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
