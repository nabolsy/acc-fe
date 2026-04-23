import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Banknote, Building2, Receipt, TrendingUp, UserCheck } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { CenteredSpinner } from '../../../components/ui/Spinner';
import { saasApi } from '../api';
import { useLanguage } from '../../../contexts/LanguageContext';

const PLAN_COLORS: Record<string, string> = {
  trial: 'rgb(148 163 184)',
  basic: 'rgb(99 102 241)',
  professional: 'rgb(59 130 246)',
  enterprise: 'rgb(16 185 129)',
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

export const DashboardPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data, isLoading } = useQuery({
    queryKey: ['saas', 'dashboard'],
    queryFn: () => saasApi.dashboard.snapshot(),
  });
  const billing = useQuery({
    queryKey: ['saas', 'billing-overview'],
    queryFn: () => saasApi.billing.overview(),
  });

  if (isLoading || !data) return <CenteredSpinner label={t('common.loading')} />;

  const kpis = [
    {
      label: t('saas.dashboard.kpi.total_companies'),
      value: data.totals.companies.toString(),
      caption: `${data.totals.companies_active} ${t('common.active')} · ${data.totals.companies_inactive} ${t('common.inactive')}`,
      icon: Building2,
      tone: 'info' as const,
    },
    {
      label: t('saas.dashboard.kpi.active_subscriptions'),
      value: data.totals.companies_active.toString(),
      caption: `${data.totals.users_total} users (${data.totals.users_active} active)`,
      icon: UserCheck,
      tone: 'success' as const,
    },
    {
      label: t('saas.dashboard.kpi.expiring_soon'),
      value: data.totals.expiring_soon.toString(),
      caption: 'next 30 days',
      icon: AlertTriangle,
      tone: 'warning' as const,
    },
    {
      label: t('saas.dashboard.kpi.mrr'),
      value: formatCurrency(data.totals.monthly_recurring_revenue),
      caption: 'based on active subscriptions',
      icon: TrendingUp,
      tone: 'success' as const,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-text-primary">{t('saas.dashboard.title')}</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, caption, icon: Icon, tone }) => (
          <Card key={label}>
            <CardBody className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
                <div className="mt-1 text-2xl font-semibold text-text-primary">{value}</div>
                <div className="mt-1 text-xs text-text-secondary">{caption}</div>
              </div>
              <Badge tone={tone} className="h-8 w-8 justify-center rounded-full p-0">
                <Icon className="h-4 w-4" />
              </Badge>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Billing KPI row — collected vs outstanding, surfaced on the overview so
          the SaaS owner sees cash-flow pressure at a glance. */}
      {billing.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardBody className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-wide text-text-secondary">{t('saas.dashboard.kpi.collected_mtd')}</div>
                <div className="mt-1 text-2xl font-semibold text-emerald-600">{formatCurrency(billing.data.collected_mtd)}</div>
                <div className="mt-1 text-xs text-text-secondary">{t('saas.dashboard.kpi.from_payments')}</div>
              </div>
              <Badge tone="success" className="h-8 w-8 justify-center rounded-full p-0"><Banknote className="h-4 w-4" /></Badge>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-wide text-text-secondary">{t('saas.dashboard.kpi.outstanding')}</div>
                <div className="mt-1 text-2xl font-semibold text-amber-600">{formatCurrency(billing.data.outstanding)}</div>
                <div className="mt-1 text-xs text-text-secondary">
                  {t('saas.dashboard.kpi.overdue_count', { count: billing.data.overdue_count })}
                </div>
              </div>
              <Badge tone="warning" className="h-8 w-8 justify-center rounded-full p-0"><Receipt className="h-4 w-4" /></Badge>
            </CardBody>
          </Card>
          <Card className="xl:col-span-2">
            <CardHeader title={t('saas.dashboard.mrr_by_plan')} />
            <CardBody className="space-y-2">
              {billing.data.by_plan.map((row) => (
                <div key={row.plan} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <Badge tone="info">{t(`saas.plans.${row.plan}`, { defaultValue: row.plan })}</Badge>
                    <span className="text-text-secondary">{row.count} {t('saas.dashboard.companies_lower', { defaultValue: 'companies' })}</span>
                  </span>
                  <span className="font-medium">{formatCurrency(row.mrr)}</span>
                </div>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-sm font-semibold">
                <span>{t('saas.dashboard.kpi.mrr')}</span>
                <span>{formatCurrency(billing.data.mrr)}</span>
              </div>
            </CardBody>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t('saas.dashboard.chart.monthly_revenue')} />
          <CardBody>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.monthly_revenue}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgb(59 130 246)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="rgb(59 130 246)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.2)" />
                  <XAxis
                    dataKey="label"
                    reversed={language === 'ar'}
                    tick={{ fontSize: 11, fill: 'rgb(100 116 139)' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'rgb(100 116 139)' }} />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value ?? 0))}
                    contentStyle={{
                      background: 'rgb(var(--bg-card))',
                      border: '1px solid rgb(var(--border))',
                      color: 'rgb(var(--text-primary))',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="rgb(59 130 246)"
                    fill="url(#rev)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t('saas.dashboard.chart.by_plan')} />
          <CardBody>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    contentStyle={{
                      background: 'rgb(var(--bg-card))',
                      border: '1px solid rgb(var(--border))',
                      color: 'rgb(var(--text-primary))',
                    }}
                  />
                  <Legend />
                  <Pie
                    data={data.companies_by_plan}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={40}
                    paddingAngle={2}
                  >
                    {data.companies_by_plan.map((entry) => (
                      <Cell key={entry.plan} fill={PLAN_COLORS[entry.plan] ?? 'rgb(100 116 139)'} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t('saas.dashboard.table.recent_registrations')} />
          <CardBody className="p-0">
            <div className="max-h-[380px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                  <tr>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.name')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.plan')}</th>
                    <th className="px-4 py-2 text-end">{t('saas.companies.table.branches')}</th>
                    <th className="px-4 py-2 text-end">{t('saas.companies.table.users')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recently_registered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-text-secondary">
                        {t('common.no_data')}
                      </td>
                    </tr>
                  ) : (
                    data.recently_registered.map((row) => (
                      <tr key={row.id} className="border-t border-border hover:bg-bg-secondary/50">
                        <td className="px-4 py-2 font-medium">
                          <Link to={`/saas/companies/${row.id}`} className="hover:text-accent-primary">
                            {language === 'ar' ? row.name_ar || row.name : row.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2 text-text-secondary">{t(`saas.plans.${row.plan}`)}</td>
                        <td className="px-4 py-2 text-end text-text-secondary">{row.branches_count}</td>
                        <td className="px-4 py-2 text-end text-text-secondary">{row.users_count}</td>
                        <td className="px-4 py-2">
                          <Badge tone={row.is_active ? 'success' : 'neutral'}>
                            {row.is_active ? t('common.active') : t('common.inactive')}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t('saas.dashboard.table.expiring_soon')} />
          <CardBody className="p-0">
            <div className="max-h-[380px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                  <tr>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.name')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.plan')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.expires')}</th>
                    <th className="px-4 py-2 text-end">{t('saas.companies.detail.of')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.expiring_soon.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-text-secondary">
                        {t('common.no_data')}
                      </td>
                    </tr>
                  ) : (
                    data.expiring_soon.map((row) => (
                      <tr key={row.id} className="border-t border-border hover:bg-bg-secondary/50">
                        <td className="px-4 py-2 font-medium">
                          <Link to={`/saas/companies/${row.id}`} className="hover:text-accent-primary">
                            {language === 'ar' ? row.name_ar || row.name : row.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2 text-text-secondary">{t(`saas.plans.${row.plan}`)}</td>
                        <td className="px-4 py-2 text-text-secondary">{row.expires_at ?? '—'}</td>
                        <td className="px-4 py-2 text-end">
                          <Badge tone={(row.days_remaining ?? 0) <= 7 ? 'danger' : 'warning'}>
                            {row.days_remaining ?? 0} d
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
