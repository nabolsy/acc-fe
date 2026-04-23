import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Badge, CenteredSpinner } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { useLanguage } from '../../../contexts/LanguageContext';
import { purchaseInvoiceApi } from '../api';
import type { InvoiceStatus, InvoiceMatch } from '../types';

const TONES: Record<InvoiceStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  draft: 'neutral', confirmed: 'info', paid: 'success', cancelled: 'danger',
};
const MATCH_TONES: Record<InvoiceMatch, 'neutral' | 'success' | 'warning'> = {
  unmatched: 'neutral', matched: 'success', discrepancy: 'warning',
};

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const PurchaseInvoiceDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const q = useQuery({ queryKey: ['purchase-invoice', id], queryFn: () => purchaseInvoiceApi.show(id!), enabled: !!id });

  if (q.isLoading) return <CenteredSpinner />;
  if (!q.data) return null;
  const d = q.data;

  return (
    <DocumentView
      title={t('erp.nav.purchase_invoices')}
      number={d.invoice_number}
      statusBadge={<Badge tone={TONES[d.status]}>{t(`erp.invoice.status.${d.status}`)}</Badge>}
      backTo="/purchasing/invoices"
      headerFields={[
        { label: t('erp.detail.vendor'),
          value: d.vendor ? (
            <Link to={`/purchasing/vendors/${d.vendor_id}`} className="text-accent-primary hover:underline">
              {language === 'ar' ? d.vendor.name_ar : d.vendor.name}
            </Link>
          ) : '—' },
        { label: t('erp.detail.invoice_date'), value: d.invoice_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.due_date'), value: d.due_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.purchase_order'),
          value: d.purchase_order ? (
            <Link to={`/purchasing/orders/${d.purchase_order.id}`} className="text-accent-primary hover:underline">
              {d.purchase_order.po_number}
            </Link>
          ) : '—' },
        { label: t('erp.detail.match'),
          value: <Badge tone={MATCH_TONES[d.match_status]}>{t(`erp.invoice.match.${d.match_status}`)}</Badge> },
        { label: t('erp.detail.amount_paid'), value: `${fmt(Number(d.amount_paid))} / ${fmt(Number(d.grand_total))}` },
      ]}
      lineColumns={[
        t('erp.detail.product'), t('erp.detail.qty'),
        t('erp.detail.unit_price'), t('erp.detail.tax'), t('erp.detail.total'),
      ]}
      lines={(d.lines ?? []).map((l, i) => ({
        key: l.id ?? String(i),
        cells: [
          l.product ? (language === 'ar' ? l.product.name_ar : l.product.name) : (l.description ?? '—'),
          l.quantity,
          fmt(Number(l.unit_price)), fmt(Number(l.tax_amount)), fmt(Number(l.line_total)),
        ],
      }))}
      totals={[
        { label: t('erp.detail.subtotal'), value: fmt(Number(d.subtotal)) },
        { label: t('erp.detail.tax'), value: fmt(Number(d.tax_total)) },
        { label: t('erp.detail.grand_total'), value: fmt(Number(d.grand_total)), emphasis: true },
      ]}
    />
  );
};
