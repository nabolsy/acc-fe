import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, FileCheck2 } from 'lucide-react';

import { Badge, Button, CenteredSpinner, Card, CardBody, CardHeader } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { downloadPdf } from '../../../utils/downloadPdf';
import { useLanguage } from '../../../contexts/LanguageContext';
import { salesInvoiceApi } from '../api';
import type { SalesInvoiceStatus, EtaStatus } from '../types';

const TONES: Record<SalesInvoiceStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  draft: 'neutral', sent: 'info', paid: 'success', overdue: 'warning', cancelled: 'danger',
};

const ETA_TONES: Record<EtaStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  not_submitted: 'neutral', pending: 'info', submitted: 'info',
  accepted: 'success', rejected: 'danger', cancelled: 'danger',
};

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const SalesInvoiceDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const q = useQuery({ queryKey: ['sales-invoice', id], queryFn: () => salesInvoiceApi.show(id!), enabled: !!id });

  if (q.isLoading) return <CenteredSpinner />;
  if (!q.data) return null;
  const d = q.data;

  return (
    <DocumentView
      title={t('erp.nav.sales_invoices')}
      number={d.invoice_number}
      statusBadge={<Badge tone={TONES[d.status]}>{t(`erp.si.status.${d.status}`)}</Badge>}
      backTo="/sales/invoices"
      actions={
        <Button variant="outline" icon={<Download className="h-4 w-4" />}
          onClick={() => downloadPdf(`/sales-invoices/${d.id}/pdf`, { filename: `${d.invoice_number}.pdf` })}>
          {t('common.pdf')}
        </Button>
      }
      headerFields={[
        { label: t('erp.detail.customer'),
          value: d.customer ? (
            <Link to={`/sales/customers/${d.customer_id}`} className="text-accent-primary hover:underline">
              {language === 'ar' ? d.customer.name_ar : d.customer.name}
            </Link>
          ) : '—' },
        { label: t('erp.detail.invoice_date'), value: d.invoice_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.due_date'), value: d.due_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.sales_order'),
          value: d.sales_order ? (
            <Link to={`/sales/orders/${d.sales_order.id}`} className="text-accent-primary hover:underline">
              {d.sales_order.order_number}
            </Link>
          ) : '—' },
        { label: t('erp.detail.amount_paid'), value: fmt(Number(d.amount_paid)) },
        { label: t('erp.detail.amount_due'), value: fmt(Number(d.amount_due)) },
      ]}
      lineColumns={[
        t('erp.detail.product'), t('erp.detail.qty'),
        t('erp.detail.unit_price'), t('erp.detail.tax'), t('erp.detail.total'),
      ]}
      lines={(d.lines ?? []).map((l) => ({
        key: l.id,
        cells: [
          l.product ? (language === 'ar' ? l.product.name_ar : l.product.name) : (l.description ?? '—'),
          l.quantity,
          fmt(Number(l.unit_price)), fmt(Number(l.tax_amount)), fmt(Number(l.line_total)),
        ],
      }))}
      totals={[
        { label: t('erp.detail.subtotal'), value: fmt(Number(d.subtotal)) },
        { label: t('erp.detail.discount'), value: fmt(Number(d.discount_total)) },
        { label: t('erp.detail.tax'), value: fmt(Number(d.tax_total)) },
        { label: t('erp.detail.grand_total'), value: fmt(Number(d.grand_total)), emphasis: true },
      ]}
      extra={
        d.eta_status && d.eta_status !== 'not_submitted' ? (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-semibold">
                <FileCheck2 className="h-4 w-4" />
                {t('erp.detail.eta_submission')}
              </div>
            </CardHeader>
            <CardBody className="grid gap-3 sm:grid-cols-3 text-sm">
              <Field label={t('erp.detail.eta_status')}
                value={<Badge tone={ETA_TONES[d.eta_status]}>{t(`erp.eta.${d.eta_status}`, { defaultValue: d.eta_status })}</Badge>} />
              <Field label={t('erp.detail.eta_uuid')} value={d.eta_uuid ?? '—'} mono />
              <Field label={t('erp.detail.eta_long_id')} value={d.eta_long_id ?? '—'} mono />
              <Field label={t('erp.detail.eta_submitted_at')} value={d.eta_submitted_at?.slice(0, 19).replace('T', ' ') ?? '—'} />
              {d.eta_error ? <Field label={t('erp.detail.eta_error')} value={<span className="text-rose-600">{d.eta_error}</span>} /> : null}
            </CardBody>
          </Card>
        ) : null
      }
    />
  );
};

const Field = ({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) => (
  <div>
    <div className="text-xs text-text-secondary">{label}</div>
    <div className={`mt-0.5 break-all ${mono ? 'font-mono text-xs' : ''}`}>{value}</div>
  </div>
);
