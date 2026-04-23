import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle, CreditCard, FileText, Send, Trash2, X } from 'lucide-react';

import { downloadPdf } from '../../../utils/downloadPdf';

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
import { salesInvoiceApi } from '../api';
import { MarkPaidModal } from '../components/MarkPaidModal';
import type { SalesInvoice, SalesInvoiceStatus } from '../types';

const TONES: Record<SalesInvoiceStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  draft: 'neutral',
  sent: 'info',
  paid: 'success',
  overdue: 'warning',
  cancelled: 'danger',
};

const ETA_TONES: Record<string, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  not_submitted: 'neutral',
  pending: 'warning',
  submitted: 'info',
  accepted: 'success',
  rejected: 'danger',
  cancelled: 'neutral',
};

export const SalesInvoicesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ status?: string; branch_id?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [payingInvoice, setPayingInvoice] = useState<SalesInvoice | null>(null);

  const query = useQuery({
    queryKey: ['sales-invoices', filters],
    queryFn: () => salesInvoiceApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['sales-invoices'] });

  const confirm = useMutation({
    mutationFn: (id: string) => salesInvoiceApi.confirm(id),
    onSuccess: async () => { toast.success(t('erp.si.confirmed')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.update_failed', { defaultValue: 'Update failed.' })),
  });

  const pay = useMutation({
    mutationFn: async ({ id, amount }: { id: string; amount?: number }) => salesInvoiceApi.markPaid(id, amount),
    onSuccess: async () => { setPayingInvoice(null); toast.success(t('erp.si.paid')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.si.pay_failed')),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => salesInvoiceApi.cancel(id),
    onSuccess: async () => { toast.success(t('erp.si.cancelled')); await invalidate(); },
  });

  const remove = useMutation({
    mutationFn: (id: string) => salesInvoiceApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.si.deleted')); await invalidate(); },
  });

  const submitEta = useMutation({
    mutationFn: (id: string) => salesInvoiceApi.submitEta(id),
    onSuccess: async (data) => {
      const accepted = data.eta_status === 'accepted';
      if (accepted) toast.success(t('erp.si.eta.accepted'));
      else toast.error(data.eta_error ?? t('erp.si.eta.rejected'));
      await invalidate();
    },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.si.eta.failed')),
  });

  const columns: DataTableColumn<SalesInvoice>[] = [
    { key: 'invoice_number', header: t('erp.si.list.number'),
      render: (r) => <Link to={`/sales/invoices/${r.id}`} className="text-accent-primary hover:underline">{r.invoice_number}</Link> },
    { key: 'customer', header: t('erp.si.list.customer'),
      render: (r) => r.customer ? (language === 'ar' ? r.customer.name_ar || r.customer.name : r.customer.name) : '—' },
    { key: 'sales_order', header: t('erp.si.list.so'),
      render: (r) => r.sales_order?.order_number ?? '—' },
    { key: 'invoice_date', header: t('erp.si.list.date'), render: (r) => r.invoice_date ?? '—' },
    { key: 'due_date', header: t('erp.si.list.due'), render: (r) => r.due_date ?? '—' },
    { key: 'grand_total', header: t('erp.si.list.total'), align: 'end', numeric: true,
      render: (r) => r.grand_total.toFixed(2) },
    { key: 'amount_due', header: t('erp.si.list.due_amount'), align: 'end', numeric: true,
      render: (r) => r.amount_due.toFixed(2) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={TONES[r.status]}>{t(`erp.si.status.${r.status}`)}</Badge> },
    { key: 'eta_status', header: t('erp.si.list.eta'),
      render: (r) => r.eta_status && r.eta_status !== 'not_submitted' ? (
        <Badge tone={ETA_TONES[r.eta_status] ?? 'neutral'}>
          {t(`erp.si.eta.status.${r.eta_status}`)}
        </Badge>
      ) : <span className="text-xs text-text-secondary">—</span> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.sales_invoices')}</h1>
        <p className="text-sm text-text-secondary">{t('erp.si.list.create_hint')}</p>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.si.list.any_status')}</option>
              <option value="draft">{t('erp.si.status.draft')}</option>
              <option value="sent">{t('erp.si.status.sent')}</option>
              <option value="paid">{t('erp.si.status.paid')}</option>
              <option value="overdue">{t('erp.si.status.overdue')}</option>
              <option value="cancelled">{t('erp.si.status.cancelled')}</option>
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
            exportFileName="sales-invoices"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => downloadPdf(`/sales-invoices/${row.id}/pdf`, { filename: `${row.invoice_number}.pdf` })}
                  aria-label={t('common.pdf', { defaultValue: 'PDF' })} title={t('common.pdf', { defaultValue: 'PDF' })} />
                {/* ETA submit: only for confirmed invoices that haven't been accepted yet.
                    Button also appears to allow retry on rejected submissions. */}
                {['sent', 'overdue', 'paid'].includes(row.status)
                  && (!row.eta_status || ['not_submitted', 'rejected', 'pending'].includes(row.eta_status)) ? (
                  <Button variant="ghost" size="sm" icon={<Send className="h-3.5 w-3.5" />}
                    onClick={() => submitEta.mutate(row.id)}
                    loading={submitEta.isPending}
                    aria-label={t('erp.si.actions.submit_eta')} title={t('erp.si.actions.submit_eta')} />
                ) : null}
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => confirm.mutate(row.id)}
                    aria-label={t('erp.si.actions.confirm')} title={t('erp.si.actions.confirm')} />
                ) : null}
                {['sent', 'overdue', 'draft'].includes(row.status) && row.amount_due > 0 ? (
                  <Button variant="ghost" size="sm" icon={<CreditCard className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      const fresh = await salesInvoiceApi.show(row.id);
                      setPayingInvoice(fresh);
                    }}
                    aria-label={t('erp.si.actions.mark_paid')} title={t('erp.si.actions.mark_paid')} />
                ) : null}
                {['draft', 'sent', 'overdue'].includes(row.status) ? (
                  <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.si.confirm_cancel'))) cancel.mutate(row.id); }}
                    aria-label={t('erp.si.actions.cancel')} title={t('erp.si.actions.cancel')} />
                ) : null}
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.si.confirm_delete', { number: row.invoice_number }))) remove.mutate(row.id); }}
                    aria-label={t('common.delete')} />
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <MarkPaidModal
        open={!!payingInvoice}
        invoice={payingInvoice}
        onClose={() => setPayingInvoice(null)}
        onSubmit={(amount) => payingInvoice ? pay.mutateAsync({ id: payingInvoice.id, amount }) : Promise.resolve()}
        submitting={pay.isPending}
      />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
