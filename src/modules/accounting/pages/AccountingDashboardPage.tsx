import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { TrendingUp, TrendingDown, Wallet, DollarSign } from 'lucide-react';

import { Card, CardBody, CardHeader, CenteredSpinner } from '../../../components/ui';
import { reportsApi } from '../api';

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const AccountingDashboardPage = () => {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['accounting-dashboard'],
    queryFn: () => reportsApi.dashboard(),
  });

  if (query.isLoading) return <CenteredSpinner />;
  const d = query.data;
  if (!d) return null;

  const kpi = [
    { label: t('erp.acct.kpi.revenue'), value: fmt(d.mtd_revenue), icon: TrendingUp, tone: 'text-emerald-600' },
    { label: t('erp.acct.kpi.expenses'), value: fmt(d.mtd_expenses), icon: TrendingDown, tone: 'text-rose-600' },
    { label: t('erp.acct.kpi.net_profit'), value: fmt(d.mtd_net_profit), icon: DollarSign, tone: d.mtd_net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600' },
    { label: t('erp.acct.kpi.cash_balance'), value: fmt(d.cash_balance), icon: Wallet, tone: 'text-blue-600' },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.accounting_dashboard')}</h1>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpi.map((k) => (
          <Card key={k.label}>
            <CardBody className="flex items-center gap-3">
              <k.icon className={`h-8 w-8 ${k.tone}`} />
              <div>
                <div className="text-xs text-muted">{k.label}</div>
                <div className="text-xl font-semibold">{k.value}</div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title={t('erp.acct.trend_title')} />
        <CardBody>
          <div className="grid grid-cols-12 gap-1">
            {d.trend.map((row) => {
              const max = Math.max(...d.trend.map((r) => Math.max(r.revenue, r.expenses)), 1);
              return (
                <div key={row.month} className="flex flex-col items-center gap-1">
                  <div className="flex h-32 items-end gap-0.5">
                    <div className="w-3 rounded-t bg-emerald-500" style={{ height: `${(row.revenue / max) * 100}%` }}
                      title={`Rev ${fmt(row.revenue)}`} />
                    <div className="w-3 rounded-t bg-rose-500" style={{ height: `${(row.expenses / max) * 100}%` }}
                      title={`Exp ${fmt(row.expenses)}`} />
                  </div>
                  <div className="text-[10px] text-muted">{row.month.slice(5)}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-4 text-xs">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-500" /> {t('erp.acct.kpi.revenue')}</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-rose-500" /> {t('erp.acct.kpi.expenses')}</span>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};
