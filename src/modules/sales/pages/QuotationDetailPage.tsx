import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react';

import { Badge, Button, CenteredSpinner } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { downloadPdf } from '../../../utils/downloadPdf';
import { useLanguage } from '../../../contexts/LanguageContext';
import { quotationApi } from '../api';
import type { QuotationStatus } from '../types';

const TONES: Record<QuotationStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  draft: 'neutral', sent: 'info', accepted: 'success', rejected: 'danger', expired: 'warning',
};

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const QuotationDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const q = useQuery({ queryKey: ['quotation', id], queryFn: () => quotationApi.show(id!), enabled: !!id });

  if (q.isLoading) return <CenteredSpinner />;
  if (!q.data) return null;
  const d = q.data;

  return (
    <DocumentView
      title={t('erp.nav.quotations')}
      number={d.quotation_number}
      statusBadge={<Badge tone={TONES[d.status]}>{t(`erp.quotation.status.${d.status}`)}</Badge>}
      backTo="/sales/quotations"
      actions={
        <Button variant="outline" icon={<Download className="h-4 w-4" />}
          onClick={() => downloadPdf(`/quotations/${d.id}/pdf`, { filename: `${d.quotation_number}.pdf` })}>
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
        { label: t('erp.detail.quotation_date'), value: d.quotation_date?.slice(0, 10) ?? '—' },
        { label: t('erp.detail.expiry_date'), value: d.expiry_date?.slice(0, 10) ?? '—' },
      ]}
      lineColumns={[
        t('erp.detail.product'), t('erp.detail.qty'),
        t('erp.detail.unit_price'), t('erp.detail.discount'),
        t('erp.detail.tax'), t('erp.detail.total'),
      ]}
      lines={(d.lines ?? []).map((l, i) => ({
        key: l.id ?? String(i),
        cells: [
          l.product ? (language === 'ar' ? l.product.name_ar : l.product.name) : (l.description ?? '—'),
          l.quantity,
          fmt(Number(l.unit_price)),
          `${Number(l.discount_percent).toFixed(2)}%`,
          fmt(Number(l.tax_amount)),
          fmt(Number(l.line_total)),
        ],
      }))}
      totals={[
        { label: t('erp.detail.subtotal'), value: fmt(Number(d.subtotal)) },
        { label: t('erp.detail.discount'), value: fmt(Number(d.discount_total)) },
        { label: t('erp.detail.tax'), value: fmt(Number(d.tax_total)) },
        { label: t('erp.detail.grand_total'), value: fmt(Number(d.grand_total)), emphasis: true },
      ]}
      extra={d.notes ? (
        <div className="rounded-md border border-border bg-bg-muted/20 p-3 text-xs text-text-secondary">
          <div className="font-medium text-text-primary mb-1">{t('erp.detail.notes')}</div>
          <div>{language === 'ar' && d.notes_ar ? d.notes_ar : d.notes}</div>
        </div>
      ) : null}
    />
  );
};
