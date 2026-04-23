import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle,
  Download,
  FileText,
  Pencil,
  PackageCheck,
  Plus,
  Search,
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
  Input,
  Select,
  useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { downloadPdf } from '../../../utils/downloadPdf';
import { purchaseOrderApi } from '../api';
import { PurchaseOrderFormModal } from '../components/PurchaseOrderFormModal';
import { ReceiveGoodsModal } from '../components/ReceiveGoodsModal';
import type {
  POStatus,
  PoReceiptStatus,
  PurchaseOrder,
  ReceivePOPayload,
  StorePOPayload,
} from '../types';

const PO_STATUS_TONES: Record<POStatus, 'neutral' | 'info' | 'warning' | 'success' | 'danger'> = {
  rfq: 'neutral',
  confirmed: 'info',
  received: 'warning',
  billed: 'success',
  cancelled: 'danger',
};

const RECEIPT_TONES: Record<PoReceiptStatus, 'neutral' | 'warning' | 'success'> = {
  pending: 'neutral',
  partial: 'warning',
  complete: 'success',
};

export const PurchaseOrdersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ search?: string; status?: string; branch_id?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [searchDraft, setSearchDraft] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [receiveOrder, setReceiveOrder] = useState<PurchaseOrder | null>(null);

  const query = useQuery({
    queryKey: ['purchase-orders', filters],
    queryFn: () => purchaseOrderApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StorePOPayload }) =>
      id ? purchaseOrderApi.update(id, payload) : purchaseOrderApi.create(payload),
    onSuccess: async () => { setFormOpen(false); setEditingId(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'confirm' | 'cancel' }) =>
      action === 'confirm' ? purchaseOrderApi.confirm(id) : purchaseOrderApi.cancel(id),
    onSuccess: async () => { toast.success(t('erp.po.updated')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.update_failed', { defaultValue: 'Update failed.' })),
  });

  const receive = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ReceivePOPayload }) =>
      purchaseOrderApi.receive(id, payload),
    onSuccess: async () => { setReceiveOrder(null); toast.success(t('erp.po.received')); await invalidate(); await queryClient.invalidateQueries({ queryKey: ['stock-levels'] }); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.po.receive_failed')),
  });

  const createBill = useMutation({
    mutationFn: (id: string) => purchaseOrderApi.createBill(id),
    onSuccess: async () => { toast.success(t('erp.po.bill_created')); await invalidate(); await queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] }); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.po.bill_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => purchaseOrderApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.po.deleted')); await invalidate(); },
  });

  const applySearch = () => setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));

  const columns: DataTableColumn<PurchaseOrder>[] = [
    { key: 'po_number', header: t('erp.po.list.number'),
      render: (r) => <Link to={`/purchasing/orders/${r.id}`} className="text-accent-primary hover:underline">{r.po_number}</Link> },
    { key: 'vendor', header: t('erp.po.list.vendor'),
      render: (r) => r.vendor ? (language === 'ar' ? r.vendor.name_ar || r.vendor.name : r.vendor.name) : '—' },
    { key: 'order_date', header: t('erp.po.list.date'), render: (r) => r.order_date ?? '—' },
    { key: 'grand_total', header: t('erp.po.list.total'), align: 'end', numeric: true,
      render: (r) => r.grand_total.toFixed(2) },
    { key: 'receipt_status', header: t('erp.po.list.receipt'),
      render: (r) => <Badge tone={RECEIPT_TONES[r.receipt_status]}>{t(`erp.po.receipt.${r.receipt_status}`)}</Badge> },
    { key: 'bill_status', header: t('erp.po.list.bill'),
      render: (r) => <Badge tone={r.bill_status === 'matched' ? 'success' : r.bill_status === 'billed' ? 'info' : 'neutral'}>
        {t(`erp.po.bill.${r.bill_status}`)}
      </Badge> },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={PO_STATUS_TONES[r.status]}>{t(`erp.po.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.purchase_orders')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditingId(null); setFormOpen(true); }}>
          {t('erp.po.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Input placeholder={t('erp.po.list.search_placeholder')} value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)} className="max-w-xs" />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>
              {t('common.search')}
            </Button>
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.po.list.any_status')}</option>
              <option value="rfq">{t('erp.po.status.rfq')}</option>
              <option value="confirmed">{t('erp.po.status.confirmed')}</option>
              <option value="received">{t('erp.po.status.received')}</option>
              <option value="billed">{t('erp.po.status.billed')}</option>
              <option value="cancelled">{t('erp.po.status.cancelled')}</option>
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
            exportFileName="purchase-orders"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => downloadPdf(`/purchase-orders/${row.id}/pdf`, { filename: `${row.po_number}.pdf` })}
                  aria-label={t('common.pdf', { defaultValue: 'PDF' })} title={t('common.pdf', { defaultValue: 'PDF' })} />
                {row.status === 'rfq' ? (
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'confirm' })}
                    aria-label={t('erp.po.actions.confirm')} title={t('erp.po.actions.confirm')} />
                ) : null}
                {['confirmed', 'received'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<PackageCheck className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      const fresh = await purchaseOrderApi.show(row.id);
                      setReceiveOrder(fresh);
                    }}
                    aria-label={t('erp.po.actions.receive')} title={t('erp.po.actions.receive')} />
                ) : null}
                {['confirmed', 'received'].includes(row.status) && row.bill_status === 'not_billed' ? (
                  <Button variant="ghost" size="sm" icon={<FileText className="h-3.5 w-3.5" />}
                    onClick={() => {
                      if (window.confirm(t('erp.po.confirm_create_bill', { po: row.po_number }))) {
                        createBill.mutate(row.id);
                      }
                    }}
                    aria-label={t('erp.po.actions.create_bill')} title={t('erp.po.actions.create_bill')} />
                ) : null}
                {['rfq', 'confirmed', 'received'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                    onClick={() => {
                      if (window.confirm(t('erp.po.confirm_cancel'))) transition.mutate({ id: row.id, action: 'cancel' });
                    }}
                    aria-label={t('erp.po.actions.cancel')} title={t('erp.po.actions.cancel')} />
                ) : null}
                {row.status === 'rfq' ? (
                  <>
                    <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => { setEditingId(row.id); setFormOpen(true); }}
                      aria-label={t('common.edit')} />
                    <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => { if (window.confirm(t('erp.po.confirm_delete', { po: row.po_number }))) remove.mutate(row.id); }}
                      aria-label={t('common.delete')} />
                  </>
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <PurchaseOrderFormModal
        open={formOpen}
        initialId={editingId}
        onClose={() => { setFormOpen(false); setEditingId(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editingId ?? undefined, payload })}
        submitting={save.isPending}
      />

      <ReceiveGoodsModal
        open={!!receiveOrder}
        order={receiveOrder}
        onClose={() => setReceiveOrder(null)}
        onSubmit={(payload) => receiveOrder ? receive.mutateAsync({ id: receiveOrder.id, payload }) : Promise.resolve()}
        submitting={receive.isPending}
      />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
