import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Lock, PlayCircle } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CardHeader, CenteredSpinner,
  Input, useToast,
} from '../../../components/ui';
import { yearEndApi } from '../api';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const YearEndPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [year, setYear] = useState(() => new Date().getFullYear() - 1);

  const locks = useQuery({ queryKey: ['year-end-locks'], queryFn: () => yearEndApi.locks() });
  const preview = useQuery({
    queryKey: ['year-end-preview', year],
    queryFn: () => yearEndApi.preview(year),
    enabled: !!year && year > 1999,
  });

  const close = useMutation({
    mutationFn: () => yearEndApi.close(year),
    onSuccess: async (d) => {
      toast.success(t('erp.year_end.closed', { year: d.year, net: fmt(d.net_income) }));
      await qc.invalidateQueries({ queryKey: ['year-end-locks'] });
      await qc.invalidateQueries({ queryKey: ['year-end-preview'] });
    },
    onError: (e: unknown) => {
      const r = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } }).response?.data : null;
      toast.error(r?.message ?? Object.values(r?.errors ?? {}).flat().join(' ') ?? t('erp.year_end.close_failed'));
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.year_end')}</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Existing locks */}
        <Card>
          <CardHeader title={t('erp.year_end.closed_periods')} />
          <CardBody className="p-0">
            {locks.isLoading ? <CenteredSpinner /> : (locks.data?.locks.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-text-secondary">
                {t('erp.year_end.no_locks')}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-bg-muted/30 text-xs text-text-secondary">
                  <tr>
                    <th className="px-3 py-2 text-start">{t('erp.year_end.locked_through')}</th>
                    <th className="px-3 py-2 text-start">{t('erp.year_end.scope')}</th>
                    <th className="px-3 py-2 text-start">{t('erp.year_end.close_je')}</th>
                    <th className="px-3 py-2 text-start">{t('erp.year_end.when')}</th>
                  </tr>
                </thead>
                <tbody>
                  {locks.data?.locks.map((l) => (
                    <tr key={l.id} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">{l.locked_through?.slice(0, 10)}</td>
                      <td className="px-3 py-2"><Badge tone="neutral">{l.scope}</Badge></td>
                      <td className="px-3 py-2 font-mono text-xs">{l.close_journal_entry?.journal_number ?? '—'}</td>
                      <td className="px-3 py-2 text-xs text-text-secondary">{l.created_at?.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
            {locks.data?.effective_cutoff ? (
              <div className="flex items-center gap-2 border-t border-border bg-amber-500/10 px-4 py-2 text-xs text-amber-700">
                <Lock className="h-3.5 w-3.5" />
                {t('erp.year_end.effective_cutoff', { date: locks.data.effective_cutoff })}
              </div>
            ) : null}
          </CardBody>
        </Card>

        {/* Close preview + trigger */}
        <Card>
          <CardHeader title={t('erp.year_end.close_title')}
            subtitle={t('erp.year_end.close_sub')} />
          <CardBody className="space-y-3">
            <Input label={t('erp.year_end.year')} type="number" min={2000} max={2100}
              value={year} onChange={(e) => setYear(Number(e.target.value))} />

            {preview.isLoading ? <CenteredSpinner /> : preview.data ? (
              <div className="rounded-md border border-border bg-bg-muted/20 px-3 py-3 text-sm">
                <div className="mb-2 text-xs text-text-secondary">
                  {preview.data.period_start} → {preview.data.period_end}
                </div>
                <div className="flex items-center justify-between">
                  <span>{t('erp.year_end.revenue_total')}</span>
                  <span className="text-emerald-600 font-medium">{fmt(preview.data.summary.revenue_total)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{t('erp.year_end.expense_total')}</span>
                  <span className="text-rose-600 font-medium">{fmt(preview.data.summary.expense_total)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-base font-semibold">
                  <span>{t('erp.year_end.net_income')}</span>
                  <span className={preview.data.net_income >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                    {fmt(preview.data.net_income)}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="me-1 inline h-3.5 w-3.5" />
              {t('erp.year_end.warning')}
            </div>

            <Button icon={<PlayCircle className="h-4 w-4" />}
              onClick={() => {
                if (window.confirm(t('erp.year_end.confirm_close', { year }))) close.mutate();
              }}
              loading={close.isPending}>
              {t('erp.year_end.close_button', { year })}
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
