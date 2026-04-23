import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Badge, CenteredSpinner } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { useLanguage } from '../../../contexts/LanguageContext';
import { purchaseOrderApi } from '../api';
import type { POStatus } from '../types';

const TONES: Record<POStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  rfq: 'neutral', confirmed: 'info', received: 'success', billed: 'success', cancelled: 'danger',
};

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const PurchaseOrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const q = useQuery({ queryKey: ['purchase-order', id], queryFn: () => purchaseOrderApi.show(id!), enabled: !!id });

  if (q.isLoading) return <CenteredSpinner />;
  if (!q.data) return null;
  const d = q.data;

  return (
    <DocumentView
      title={t('erp.nav.purchase_orders')}
      number={d.po_number}
      statusBadge={<Badge tone={TONES[d.status]}>{t(`erp.po.status.${d.status}`)}</Badge>}
      backTo="/purchasing/orders"
      headerFields={[
        { label: t('erp.detail.vendor'),
          value: d.vendor ? (
            <Link to={`/purchasing/vendors/${d.vendor_id}`} className="text-accent-primary hover:underline">
              {language === 'ar' ? d.vendor.name_ar : d.vendor.name}
            </Link>
          ) : '—' },
        { label: t('erp.detail.order_date'), value: d.order_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.expected_delivery'), value: d.expected_delivery_date?.slice(0, 10) ?? '—' },
        { label: t('erp.po.list.receipt'),
          value: <Badge tone={d.receipt_status === 'complete' ? 'success' : d.receipt_status === 'partial' ? 'warning' : 'neutral'}>
            {t(`erp.po.receipt.${d.receipt_status}`)}
          </Badge> },
        { label: t('erp.po.list.billing'),
          value: <Badge tone={d.bill_status === 'matched' ? 'success' : d.bill_status === 'billed' ? 'info' : 'neutral'}>
            {t(`erp.po.bill.${d.bill_status}`)}
          </Badge> },
      ]}
      lineColumns={[
        t('erp.detail.product'), t('erp.detail.ordered'), t('erp.detail.received'),
        t('erp.detail.unit_price'), t('erp.detail.tax'), t('erp.detail.total'),
      ]}
      lines={(d.lines ?? []).map((l, i) => ({
        key: l.id ?? String(i),
        cells: [
          l.product ? (language === 'ar' ? l.product.name_ar : l.product.name) : (l.description ?? '—'),
          l.ordered_qty, l.received_qty,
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
