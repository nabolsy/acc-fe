import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react';

import { Badge, Button, CenteredSpinner } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { downloadPdf } from '../../../utils/downloadPdf';
import { useLanguage } from '../../../contexts/LanguageContext';
import { salesOrderApi } from '../api';
import type { SalesOrderStatus } from '../types';

const TONES: Record<SalesOrderStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  draft: 'neutral', confirmed: 'info', delivered: 'success', invoiced: 'success', cancelled: 'danger',
};

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const SalesOrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const q = useQuery({ queryKey: ['sales-order', id], queryFn: () => salesOrderApi.show(id!), enabled: !!id });

  if (q.isLoading) return <CenteredSpinner />;
  if (!q.data) return null;
  const d = q.data;

  return (
    <DocumentView
      title={t('erp.nav.sales_orders')}
      number={d.order_number}
      statusBadge={<Badge tone={TONES[d.status]}>{t(`erp.so.status.${d.status}`)}</Badge>}
      backTo="/sales/orders"
      actions={
        <Button variant="outline" icon={<Download className="h-4 w-4" />}
          onClick={() => downloadPdf(`/sales-orders/${d.id}/pdf`, { filename: `${d.order_number}.pdf` })}>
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
        { label: t('erp.detail.order_date'), value: d.order_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.delivery_date'), value: d.delivery_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.quotation'),
          value: d.quotation ? (
            <Link to={`/sales/quotations/${d.quotation.id}`} className="text-accent-primary hover:underline">
              {d.quotation.quotation_number}
            </Link>
          ) : '—' },
        { label: t('erp.so.list.delivery'),
          value: <Badge tone={d.delivery_status === 'complete' ? 'success' : d.delivery_status === 'partial' ? 'warning' : 'neutral'}>
            {t(`erp.so.delivery.${d.delivery_status}`)}
          </Badge> },
        { label: t('erp.so.list.invoicing'),
          value: <Badge tone={d.invoice_status === 'paid' ? 'success' : d.invoice_status === 'invoiced' ? 'info' : 'neutral'}>
            {t(`erp.so.invoice.${d.invoice_status}`)}
          </Badge> },
      ]}
      lineColumns={[
        t('erp.detail.product'), t('erp.detail.ordered'), t('erp.detail.delivered'),
        t('erp.detail.unit_price'), t('erp.detail.tax'), t('erp.detail.total'),
      ]}
      lines={(d.lines ?? []).map((l) => ({
        key: l.id,
        cells: [
          l.product ? (language === 'ar' ? l.product.name_ar : l.product.name) : (l.description ?? '—'),
          l.ordered_qty, l.delivered_qty,
          fmt(Number(l.unit_price)), fmt(Number(l.tax_amount)), fmt(Number(l.line_total)),
        ],
      }))}
      totals={[
        { label: t('erp.detail.subtotal'), value: fmt(Number(d.subtotal)) },
        { label: t('erp.detail.discount'), value: fmt(Number(d.discount_total)) },
        { label: t('erp.detail.tax'), value: fmt(Number(d.tax_total)) },
        { label: t('erp.detail.grand_total'), value: fmt(Number(d.grand_total)), emphasis: true },
      ]}
    />
  );
};
