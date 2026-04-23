import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Download, GitCompareArrows, Pencil, Trash2 } from 'lucide-react';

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
import { purchaseInvoiceApi } from '../api';
import { MatchResultModal } from '../components/MatchResultModal';
import type {
  InvoiceMatch,
  InvoiceStatus,
  MatchResult,
  PurchaseInvoice,
} from '../types';

const STATUS_TONES: Record<InvoiceStatus, 'neutral' | 'info' | 'success' | 'danger'> = {
  draft: 'neutral',
  confirmed: 'info',
  paid: 'success',
  cancelled: 'danger',
};

const MATCH_TONES: Record<InvoiceMatch, 'neutral' | 'success' | 'danger'> = {
  unmatched: 'neutral',
  matched: 'success',
  discrepancy: 'danger',
};

export const PurchaseInvoicesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ status?: string; match_status?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);

  const query = useQuery({
    queryKey: ['purchase-invoices', filters],
    queryFn: () => purchaseInvoiceApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });

  const confirm = useMutation({
    mutationFn: (id: string) => purchaseInvoiceApi.confirm(id),
    onSuccess: async () => { toast.success(t('erp.invoice.confirmed')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.update_failed', { defaultValue: 'Update failed.' })),
  });

  const match = useMutation({
    mutationFn: (id: string) => purchaseInvoiceApi.match(id),
    onSuccess: async (result) => { setMatchResult(result); toast.success(t('erp.invoice.matched')); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('erp.invoice.match_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => purchaseInvoiceApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.invoice.deleted')); await invalidate(); },
  });

  const columns: DataTableColumn<PurchaseInvoice>[] = [
    { key: 'invoice_number', header: t('erp.invoice.list.number'),
      render: (r) => <Link to={`/purchasing/invoices/${r.id}`} className="text-accent-primary hover:underline">{r.invoice_number}</Link> },
    { key: 'vendor', header: t('erp.invoice.list.vendor'),
      render: (r) => r.vendor ? (language === 'ar' ? r.vendor.name_ar || r.vendor.name : r.vendor.name) : '—' },
    { key: 'purchase_order', header: t('erp.invoice.list.po'),
      render: (r) => r.purchase_order?.po_number ?? '—' },
    { key: 'invoice_date', header: t('erp.invoice.list.date'), render: (r) => r.invoice_date ?? '—' },
    { key: 'due_date', header: t('erp.invoice.list.due'), render: (r) => r.due_date ?? '—' },
    { key: 'grand_total', header: t('erp.invoice.list.total'), align: 'end', numeric: true,
      render: (r) => r.grand_total.toFixed(2) },
    { key: 'amount_due', header: t('erp.invoice.list.due_amount'), align: 'end', numeric: true,
      render: (r) => r.amount_due.toFixed(2) },
    { key: 'match_status', header: t('erp.invoice.list.match'),
      render: (r) => <Badge tone={MATCH_TONES[r.match_status]}>{t(`erp.invoice.match_status.${r.match_status}`)}</Badge> },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.invoice.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.purchase_invoices')}</h1>
        <p className="text-sm text-text-secondary">{t('erp.invoice.list.create_hint')}</p>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.invoice.list.any_status')}</option>
              <option value="draft">{t('erp.invoice.status.draft')}</option>
              <option value="confirmed">{t('erp.invoice.status.confirmed')}</option>
              <option value="paid">{t('erp.invoice.status.paid')}</option>
              <option value="cancelled">{t('erp.invoice.status.cancelled')}</option>
            </Select>
            <Select value={filters.match_status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, match_status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.invoice.list.any_match')}</option>
              <option value="unmatched">{t('erp.invoice.match_status.unmatched')}</option>
              <option value="matched">{t('erp.invoice.match_status.matched')}</option>
              <option value="discrepancy">{t('erp.invoice.match_status.discrepancy')}</option>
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
            exportFileName="purchase-invoices"
            showBranchColumn branchIdAccessor={(r) => r.branch_id}
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => downloadPdf(`/purchase-invoices/${row.id}/pdf`, { filename: `${row.invoice_number}.pdf` })}
                  aria-label={t('common.pdf', { defaultValue: 'PDF' })} title={t('common.pdf', { defaultValue: 'PDF' })} />
                {row.status === 'draft' ? (
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => confirm.mutate(row.id)} aria-label={t('erp.invoice.actions.confirm')}
                    title={t('erp.invoice.actions.confirm')} />
                ) : null}
                {row.purchase_order_id ? (
                  <Button variant="ghost" size="sm" icon={<GitCompareArrows className="h-3.5 w-3.5" />}
                    onClick={() => match.mutate(row.id)} aria-label={t('erp.invoice.actions.match')}
                    title={t('erp.invoice.actions.match')} />
                ) : null}
                {row.status === 'draft' ? (
                  <>
                    <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                      disabled title={t('erp.invoice.edit_phase_later', { defaultValue: 'Full invoice editing ships alongside accounting (Phase 9).' })}
                      aria-label={t('common.edit')} />
                    <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => { if (window.confirm(t('erp.invoice.confirm_delete', { number: row.invoice_number }))) remove.mutate(row.id); }}
                      aria-label={t('common.delete')} />
                  </>
                ) : null}
              </>
            )}
          />
        </CardBody>
      </Card>

      <MatchResultModal open={!!matchResult} result={matchResult} onClose={() => setMatchResult(null)} />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
