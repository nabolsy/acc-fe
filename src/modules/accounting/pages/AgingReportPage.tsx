import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  Card, CardBody, CardHeader, CenteredSpinner, DataTable, DateInput, Tabs,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { agingApi, type AgingReport, type AgingRow } from '../api';

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Side = 'ar' | 'ap';

export const AgingReportPage = () => {
  const { t } = useTranslation();
  const [side, setSide] = useState<Side>('ar');
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));

  const q = useQuery({
    queryKey: ['aging', side, asOf],
    queryFn: () => side === 'ar' ? agingApi.ar(asOf) : agingApi.ap(asOf),
    enabled: !!asOf,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-semibold">{t('erp.nav.aging')}</h1>
        <div className="min-w-[14rem]">
          <DateInput label={t('erp.aging.as_of')} value={asOf}
            onChange={(e) => setAsOf(e.target.value)} />
        </div>
      </div>

      <Tabs<Side>
        tabs={[
          { value: 'ar', label: t('erp.aging.ar') },
          { value: 'ap', label: t('erp.aging.ap') },
        ]}
        value={side}
        onChange={setSide}
      />

      {q.isLoading ? <CenteredSpinner /> : q.data ? <AgingBody data={q.data} side={side} /> : null}
    </div>
  );
};

const AgingBody = ({ data, side }: { data: AgingReport; side: Side }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const bucketLabel = (k: string) =>
    ({ not_due: t('erp.aging.not_due'),
       '0_30': t('erp.aging.b_0_30'),
       '31_60': t('erp.aging.b_31_60'),
       '61_90': t('erp.aging.b_61_90'),
       '90_plus': t('erp.aging.b_90_plus') } as Record<string, string>)[k] ?? k;

  const columns: DataTableColumn<AgingRow>[] = [
    { key: 'party', header: side === 'ar' ? t('erp.aging.customer') : t('erp.aging.vendor'),
      render: (r) => language === 'ar' ? r.party_name_ar : r.party_name },
    { key: 'not_due', header: bucketLabel('not_due'), align: 'end', numeric: true,
      render: (r) => fmt(r.buckets.not_due) },
    { key: '0_30', header: bucketLabel('0_30'), align: 'end', numeric: true,
      render: (r) => fmt(r.buckets['0_30']) },
    { key: '31_60', header: bucketLabel('31_60'), align: 'end', numeric: true,
      render: (r) => fmt(r.buckets['31_60']) },
    { key: '61_90', header: bucketLabel('61_90'), align: 'end', numeric: true,
      render: (r) => fmt(r.buckets['61_90']) },
    { key: '90_plus', header: bucketLabel('90_plus'), align: 'end', numeric: true,
      render: (r) => (
        <span className={Number(r.buckets['90_plus']) > 0 ? 'text-rose-600' : ''}>
          {fmt(r.buckets['90_plus'])}
        </span>
      ) },
    { key: 'total', header: t('common.total'), align: 'end', numeric: true,
      render: (r) => <span className="font-semibold">{fmt(r.total)}</span> },
  ];

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-5">
        {['not_due', '0_30', '31_60', '61_90', '90_plus'].map((b) => (
          <Card key={b}><CardBody>
            <div className="text-xs text-text-secondary">{bucketLabel(b)}</div>
            <div className="text-xl font-semibold">{fmt((data.totals as Record<string, number>)[b])}</div>
            <div className="text-xs text-text-secondary">{data.base_currency}</div>
          </CardBody></Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="font-semibold">
            {side === 'ar' ? t('erp.aging.ar_title') : t('erp.aging.ap_title')}
          </div>
          <div className="text-xs text-text-secondary">
            {t('erp.aging.grand_total')}: <strong>{fmt(data.totals.grand)}</strong> {data.base_currency}
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <DataTable
            columns={columns}
            rows={data.rows}
            rowKey={(r) => r.party_id}
            exportFileName={`${side}-aging-${data.as_of}`}
          />
        </CardBody>
      </Card>
    </>
  );
};
