import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowRightLeft, CheckCircle, FileText, Pencil, Plus, Send, Trash2, X } from 'lucide-react';

import { downloadPdf } from '../../../utils/downloadPdf';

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
import { quotationApi } from '../api';
import { QuotationFormModal } from '../components/QuotationFormModal';
import type { Quotation, QuotationStatus, StoreQuotationPayload } from '../types';

const TONES: Record<QuotationStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  draft: 'neutral',
  sent: 'info',
  accepted: 'success',
  rejected: 'danger',
  expired: 'warning',
};

export const QuotationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ status?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['quotations', filters],
    queryFn: () => quotationApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['quotations'] });

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StoreQuotationPayload }) =>
      id ? quotationApi.update(id, payload) : quotationApi.create(payload),
    onSuccess: async () => { setFormOpen(false); setEditingId(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'send' | 'accept' | 'reject' }) => {
      if (action === 'send') return quotationApi.send(id);
      if (action === 'accept') return quotationApi.accept(id);
      return quotationApi.reject(id);
    },
    onSuccess: async () => { toast.success(t('erp.quotation.updated')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.update_failed', { defaultValue: 'Update failed.' })),
  });

  const convert = useMutation({
    mutationFn: (id: string) => quotationApi.convertToOrder(id),
    onSuccess: async (order) => {
      toast.success(t('erp.quotation.converted', { so: order.order_number }));
      await invalidate();
      await queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
    },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.quotation.convert_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => quotationApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.quotation.deleted')); await invalidate(); },
  });

  const columns: DataTableColumn<Quotation>[] = [
    { key: 'quotation_number', header: t('erp.quotation.list.number'),
      render: (r) => <Link to={`/sales/quotations/${r.id}`} className="text-accent-primary hover:underline">{r.quotation_number}</Link> },
    { key: 'customer', header: t('erp.quotation.list.customer'),
      render: (r) => r.customer ? (language === 'ar' ? r.customer.name_ar || r.customer.name : r.customer.name) : '—' },
    { key: 'quotation_date', header: t('erp.quotation.list.date'), render: (r) => r.quotation_date ?? '—' },
    { key: 'expiry_date', header: t('erp.quotation.list.expiry'), render: (r) => r.expiry_date ?? '—' },
    { key: 'grand_total', header: t('erp.quotation.list.total'), align: 'end', numeric: true,
      render: (r) => r.grand_total.toFixed(2) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={TONES[r.status]}>{t(`erp.quotation.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.quotations')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditingId(null); setFormOpen(true); }}>
          {t('erp.quotation.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.quotation.list.any_status')}</option>
              <option value="draft">{t('erp.quotation.status.draft')}</option>
              <option value="sent">{t('erp.quotation.status.sent')}</option>
              <option value="accepted">{t('erp.quotation.status.accepted')}</option>
              <option value="rejected">{t('erp.quotation.status.rejected')}</option>
              <option value="expired">{t('erp.quotation.status.expired')}</option>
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
            exportFileName="quotations"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => downloadPdf(`/quotations/${row.id}/pdf`, { filename: `${row.quotation_number}.pdf` })}
                  aria-label={t('common.pdf', { defaultValue: 'PDF' })} title={t('common.pdf', { defaultValue: 'PDF' })} />
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<Send className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'send' })}
                    aria-label={t('erp.quotation.actions.send')} title={t('erp.quotation.actions.send')} />
                ) : null}
                {['draft', 'sent'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'accept' })}
                    aria-label={t('erp.quotation.actions.accept')} title={t('erp.quotation.actions.accept')} />
                ) : null}
                {row.status === 'accepted' && !row.converted_to_sales_order_id ? (
                  <Button variant="ghost" size="sm" icon={<ArrowRightLeft className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.quotation.confirm_convert'))) convert.mutate(row.id); }}
                    aria-label={t('erp.quotation.actions.convert')} title={t('erp.quotation.actions.convert')} />
                ) : null}
                {['draft', 'sent'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                    onClick={() => transition.mutate({ id: row.id, action: 'reject' })}
                    aria-label={t('erp.quotation.actions.reject')} title={t('erp.quotation.actions.reject')} />
                ) : null}
                {['draft', 'sent'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => { setEditingId(row.id); setFormOpen(true); }} aria-label={t('common.edit')} />
                ) : null}
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.quotation.confirm_delete', { number: row.quotation_number }))) remove.mutate(row.id); }}
                    aria-label={t('common.delete')} />
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <QuotationFormModal
        open={formOpen}
        initialId={editingId}
        onClose={() => { setFormOpen(false); setEditingId(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editingId ?? undefined, payload })}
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
