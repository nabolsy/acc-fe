import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Badge, Card, CardBody, CardHeader, CenteredSpinner, Input } from '../../../components/ui';
import { vatReturnApi, type VatBucket, type VatReturn } from '../api';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const VatReturnPage = () => {
  const { t } = useTranslation();
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));

  const q = useQuery({
    queryKey: ['vat-return', period],
    queryFn: () => vatReturnApi.fetch(period),
    enabled: !!period,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.vat_return')}</h1>

      <Card>
        <CardBody className="flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem]">
            <Input label={t('erp.vat.period')} type="month" value={period}
              onChange={(e) => setPeriod(e.target.value)} />
          </div>
        </CardBody>
      </Card>

      {q.isLoading ? <CenteredSpinner /> : q.data ? <VatReturnBody data={q.data} /> : null}
    </div>
  );
};

const VatReturnBody = ({ data }: { data: VatReturn }) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      {/* Headline numbers */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardBody>
          <div className="text-xs text-text-secondary">{t('erp.vat.output_vat')}</div>
          <div className="text-2xl font-semibold text-emerald-600">{fmt(data.output_vat)}</div>
        </CardBody></Card>
        <Card><CardBody>
          <div className="text-xs text-text-secondary">{t('erp.vat.input_vat')}</div>
          <div className="text-2xl font-semibold text-blue-600">{fmt(data.input_vat)}</div>
        </CardBody></Card>
        <Card><CardBody>
          <div className="text-xs text-text-secondary">
            {data.is_refund ? t('erp.vat.net_refund') : t('erp.vat.net_payable')}
          </div>
          <div className={`text-2xl font-semibold ${data.is_refund ? 'text-blue-600' : 'text-rose-600'}`}>
            {fmt(data.is_refund ? data.net_vat_refundable : data.net_vat_payable)}
          </div>
        </CardBody></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <VatSection title={t('erp.vat.sales_output')} bucket={data.sales} />
        <VatSection title={t('erp.vat.purchases_input')} bucket={data.purchases} />
      </div>

      <Card>
        <CardHeader title={t('erp.vat.period_title', { start: data.period_start, end: data.period_end })} />
        <CardBody className="text-xs text-text-secondary">
          {t('erp.vat.disclaimer')}
        </CardBody>
      </Card>
    </div>
  );
};

const VatSection = ({ title, bucket }: { title: string; bucket: VatBucket }) => {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader title={title}
        action={<Badge tone="neutral">{t('erp.vat.invoice_count', { count: bucket.invoice_count })}</Badge>} />
      <CardBody className="p-0">
        <table className="w-full text-sm">
          <thead className="bg-bg-muted/30 text-xs text-text-secondary">
            <tr>
              <th className="px-3 py-2 text-start">{t('erp.vat.rate_band')}</th>
              <th className="px-3 py-2 text-end">{t('erp.vat.net')}</th>
              <th className="px-3 py-2 text-end">{t('erp.vat.tax')}</th>
            </tr>
          </thead>
          <tbody>
            {bucket.by_rate.map((b) => (
              <tr key={b.label} className={`border-t border-border ${(b.net || b.tax) ? '' : 'text-text-secondary'}`}>
                <td className="px-3 py-2">{b.label}</td>
                <td className="px-3 py-2 text-end">{fmt(b.net)}</td>
                <td className="px-3 py-2 text-end">{fmt(b.tax)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-bg-muted/30 text-sm font-medium">
              <td className="px-3 py-2">{t('erp.vat.total')}</td>
              <td className="px-3 py-2 text-end">{fmt(bucket.total_net)}</td>
              <td className="px-3 py-2 text-end">{fmt(bucket.total_tax)}</td>
            </tr>
          </tfoot>
        </table>
      </CardBody>
    </Card>
  );
};
