import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CardHeader, CenteredSpinner,
  DataTable, DateInput, useToast, type DataTableColumn,
} from '../../../components/ui';
import { fxRevaluationApi, type FxRevalPreview, type FxRevalRow } from '../api';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const FxRevaluationPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));

  const preview = useQuery({
    queryKey: ['fx-reval', asOf],
    queryFn: () => fxRevaluationApi.preview(asOf),
    enabled: !!asOf,
  });

  const post = useMutation({
    mutationFn: () => fxRevaluationApi.post(asOf),
    onSuccess: async (d) => {
      toast.success(t('erp.fx_reval.posted', { number: d.journal_number }));
      await qc.invalidateQueries();
    },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? t('erp.fx_reval.post_failed');
      toast.error(msg);
    },
  });

  const columns: DataTableColumn<FxRevalRow>[] = [
    { key: 'invoice_number', header: t('erp.fx_reval.invoice') },
    { key: 'currency', header: t('erp.fx_reval.currency'),
      render: (r) => <Badge tone="info">{r.currency}</Badge> },
    { key: 'outstanding_foreign', header: t('erp.fx_reval.outstanding'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.outstanding_foreign)) },
    { key: 'invoice_rate', header: t('erp.fx_reval.invoice_rate'), align: 'end', numeric: true,
      render: (r) => Number(r.invoice_rate).toFixed(4) },
    { key: 'current_rate', header: t('erp.fx_reval.current_rate'), align: 'end', numeric: true,
      render: (r) => Number(r.current_rate).toFixed(4) },
    { key: 'booked_base', header: t('erp.fx_reval.booked'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.booked_base)) },
    { key: 'restated_base', header: t('erp.fx_reval.restated'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.restated_base)) },
    { key: 'unrealized', header: t('erp.fx_reval.unrealized'), align: 'end', numeric: true,
      render: (r) => (
        <span className={Number(r.unrealized) >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
          {fmt(Number(r.unrealized))}
        </span>
      ) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.fx_revaluation')}</h1>
        <div className="flex gap-2 items-end">
          <div className="min-w-[12rem]">
            <DateInput label={t('erp.fx_reval.as_of')} value={asOf}
              onChange={(e) => setAsOf(e.target.value)} />
          </div>
          <Button variant="outline" icon={<RefreshCw className="h-4 w-4" />}
            onClick={() => qc.invalidateQueries({ queryKey: ['fx-reval'] })}>
            {t('common.refresh')}
          </Button>
        </div>
      </div>

      {preview.isLoading ? <CenteredSpinner /> : preview.data ? (
        <Body data={preview.data} columns={columns}
          posting={post.isPending}
          onPost={() => {
            if (window.confirm(t('erp.fx_reval.confirm_post'))) post.mutate();
          }} />
      ) : null}
    </div>
  );
};

const Body = ({
  data, columns, posting, onPost,
}: {
  data: FxRevalPreview; columns: DataTableColumn<FxRevalRow>[];
  posting: boolean; onPost: () => void;
}) => {
  const { t } = useTranslation();
  const arDelta = Number(data.ar_unrealized_total);
  const apDelta = Number(data.ap_unrealized_total);
  const canPost = Math.abs(arDelta) >= 0.01 || Math.abs(apDelta) >= 0.01;

  const stat = (label: string, value: number) => (
    <Card><CardBody>
      <div className="text-xs text-text-secondary">{label}</div>
      <div className="flex items-center gap-2 text-2xl font-semibold">
        {value >= 0 ? <TrendingUp className="h-5 w-5 text-emerald-600" /> : <TrendingDown className="h-5 w-5 text-rose-600" />}
        <span className={value >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{fmt(value)}</span>
        <span className="text-xs text-text-secondary">{data.base_currency}</span>
      </div>
    </CardBody></Card>
  );

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {stat(t('erp.fx_reval.ar_unrealized'), arDelta)}
        {stat(t('erp.fx_reval.ap_unrealized'), apDelta)}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">{t('erp.fx_reval.ar_lines')}</div>
              <div className="text-xs text-text-secondary">{t('erp.fx_reval.ar_hint')}</div>
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <DataTable columns={columns} rows={data.ar.rows} rowKey={(r) => r.invoice_id}
            exportFileName="ar-fx-reval" />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="font-semibold">{t('erp.fx_reval.ap_lines')}</div>
          <div className="text-xs text-text-secondary">{t('erp.fx_reval.ap_hint')}</div>
        </CardHeader>
        <CardBody className="p-0">
          <DataTable columns={columns} rows={data.ap.rows} rowKey={(r) => r.invoice_id}
            exportFileName="ap-fx-reval" />
        </CardBody>
      </Card>

      <Card><CardBody>
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-text-secondary max-w-xl">
            {t('erp.fx_reval.post_hint')}
          </div>
          <Button disabled={!canPost} loading={posting} onClick={onPost}>
            {t('erp.fx_reval.post_button')}
          </Button>
        </div>
      </CardBody></Card>
    </>
  );
};
