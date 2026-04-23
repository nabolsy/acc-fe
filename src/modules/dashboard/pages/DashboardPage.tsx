import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, Banknote, Clock,
  DollarSign, Factory, Receipt, Wallet,
} from 'lucide-react';

import { apiClient } from '../../../api/client';
import { Badge, Card, CardBody, CardHeader, CenteredSpinner, FilterBar, type DateRange } from '../../../components/ui';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { useLanguage } from '../../../contexts/LanguageContext';

interface Overview {
  mtd_revenue: number;
  mtd_expenses: number;
  mtd_net_profit: number;
  cash_balance: number;
  bank_count: number;
  trend: Array<{ month: string; revenue: number; expenses: number }>;
  ar_outstanding: number;
  ap_outstanding: number;
  top_receivables: Array<{
    id: string; invoice_number: string; grand_total: number; amount_paid: number; due: number;
    due_date: string | null; status: string;
    customer: { name: string; name_ar: string } | null;
  }>;
  top_payables: Array<{
    id: string; invoice_number: string; grand_total: number; amount_paid: number; due: number;
    due_date: string | null; status: string;
    vendor: { name: string; name_ar: string } | null;
  }>;
  low_stock: Array<{ id: string; sku: string; name: string; name_ar: string; on_hand: number; reorder_point: number }>;
  recent_activity: Array<{ id: string; journal_number: string; date: string; reference_type: string; description: string | null; total_debit: number }>;
  open_sales_orders: number;
  wip_production_orders: number;
}

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtInt = (n: number) => n.toLocaleString();

export const DashboardPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const user = useCompanyAuthStore((s) => s.user);
  const company = useCompanyAuthStore((s) => s.company);

  const [range, setRange] = useState<DateRange>({});
  const [branchId, setBranchId] = useState<string | ''>('');

  const filters = {
    from_date: range.from ?? undefined,
    to_date: range.to ?? undefined,
    branch_id: branchId || undefined,
  };

  const q = useQuery({
    queryKey: ['company-overview', filters],
    queryFn: async () => (await apiClient.get<{ data: Overview }>('/reports/company-overview', {
      tokenKind: 'company', params: filters,
    })).data.data,
  });

  const isArabic = language === 'ar';
  const companyName = isArabic ? company?.name_ar : company?.name;
  const d = q.data;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">{t('erp.dashboard.title')}</h1>
        <p className="text-sm text-text-secondary">
          {t('erp.dashboard.welcome_line', { name: user?.name ?? '', company: companyName, defaultValue: `${companyName} — welcome back, ${user?.name}.` })}
        </p>
      </div>

      <FilterBar
        dateRange={{ value: range, onChange: setRange }}
        branch={{ value: branchId, onChange: setBranchId }}
        onReset={() => { setRange({}); setBranchId(''); }}
      />

      {q.isLoading || !d ? <CenteredSpinner /> : (
        <DashboardBody d={d} isArabic={isArabic} />
      )}
    </div>
  );
};

const DashboardBody = ({ d, isArabic }: { d: Overview; isArabic: boolean }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      {/* Top KPI row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={ArrowUpRight} label={t('erp.dashboard.kpi.revenue')} value={fmt(d.mtd_revenue)} tone="emerald" />
        <KpiCard icon={ArrowDownRight} label={t('erp.dashboard.kpi.expenses')} value={fmt(d.mtd_expenses)} tone="rose" />
        <KpiCard icon={DollarSign} label={t('erp.dashboard.kpi.net_profit')} value={fmt(d.mtd_net_profit)} tone={d.mtd_net_profit >= 0 ? 'emerald' : 'rose'} />
        <KpiCard icon={Wallet} label={t('erp.dashboard.kpi.cash')} value={fmt(d.cash_balance)} tone="blue"
          hint={t('erp.dashboard.kpi.bank_count', { count: d.bank_count })} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Receipt} label={t('erp.dashboard.kpi.ar_outstanding')} value={fmt(d.ar_outstanding)} tone="amber" />
        <KpiCard icon={Banknote} label={t('erp.dashboard.kpi.ap_outstanding')} value={fmt(d.ap_outstanding)} tone="amber" />
        <KpiCard icon={Clock} label={t('erp.dashboard.kpi.open_sos')} value={fmtInt(d.open_sales_orders)} tone="blue" />
        <KpiCard icon={Factory} label={t('erp.dashboard.kpi.wip_mos')} value={fmtInt(d.wip_production_orders)} tone="purple" />
      </div>

      <Card>
        <CardHeader title={t('erp.dashboard.chart_title')} subtitle={t('erp.dashboard.chart_sub')} />
        <CardBody>
          <TrendChart data={d.trend} />
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t('erp.dashboard.top_ar')}
            action={<Link to="/sales/invoices" className="text-xs text-accent-primary hover:underline">{t('erp.dashboard.view_all')}</Link>} />
          <CardBody className="p-0">
            {d.top_receivables.length === 0 ? <Empty text={t('common.no_data')} /> :
              <InvoiceTable rows={d.top_receivables.map((r) => ({
                key: r.id, number: r.invoice_number, party: r.customer ? (isArabic ? r.customer.name_ar : r.customer.name) : '—',
                due: r.due, due_date: r.due_date, status: r.status,
              }))} />}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t('erp.dashboard.top_ap')}
            action={<Link to="/purchasing/invoices" className="text-xs text-accent-primary hover:underline">{t('erp.dashboard.view_all')}</Link>} />
          <CardBody className="p-0">
            {d.top_payables.length === 0 ? <Empty text={t('common.no_data')} /> :
              <InvoiceTable rows={d.top_payables.map((r) => ({
                key: r.id, number: r.invoice_number, party: r.vendor ? (isArabic ? r.vendor.name_ar : r.vendor.name) : '—',
                due: r.due, due_date: r.due_date, status: r.status,
              }))} />}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t('erp.dashboard.low_stock')}
            action={<Link to="/products/items" className="text-xs text-accent-primary hover:underline">{t('erp.dashboard.view_all')}</Link>} />
          <CardBody className="p-0">
            {d.low_stock.length === 0 ? <Empty text={t('erp.dashboard.low_stock_empty')} /> : (
              <table className="w-full text-sm">
                <thead className="bg-bg-muted/30 text-xs text-text-secondary">
                  <tr>
                    <th className="px-3 py-2 text-start">{t('erp.dashboard.product')}</th>
                    <th className="px-3 py-2 text-end">{t('erp.dashboard.on_hand')}</th>
                    <th className="px-3 py-2 text-end">{t('erp.dashboard.reorder_point')}</th>
                  </tr>
                </thead>
                <tbody>
                  {d.low_stock.map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                          <span>
                            <span className="me-1 font-mono text-xs text-text-secondary">{r.sku}</span>
                            {isArabic ? r.name_ar || r.name : r.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-end font-medium">{fmt(r.on_hand)}</td>
                      <td className="px-3 py-2 text-end text-text-secondary">{fmt(r.reorder_point)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t('erp.dashboard.recent_activity')}
            action={<Link to="/accounting/journal-entries" className="text-xs text-accent-primary hover:underline">{t('erp.dashboard.view_all')}</Link>} />
          <CardBody className="p-0">
            {d.recent_activity.length === 0 ? <Empty text={t('common.no_data')} /> : (
              <table className="w-full text-sm">
                <tbody>
                  {d.recent_activity.map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-b-0">
                      <td className="px-3 py-2 font-mono text-xs text-text-secondary">{r.date}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Badge tone="neutral">{t(`erp.je.ref.${r.reference_type}`, { defaultValue: r.reference_type })}</Badge>
                          <span className="truncate">{r.description ?? r.journal_number}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-end text-sm">{fmt(r.total_debit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

const KpiCard = ({
  icon: Icon, label, value, tone, hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone: 'emerald' | 'rose' | 'blue' | 'amber' | 'purple';
  hint?: string;
}) => {
  const toneMap = {
    emerald: 'text-emerald-600 bg-emerald-500/10',
    rose: 'text-rose-600 bg-rose-500/10',
    blue: 'text-blue-600 bg-blue-500/10',
    amber: 'text-amber-600 bg-amber-500/10',
    purple: 'text-purple-600 bg-purple-500/10',
  } as const;
  return (
    <Card>
      <CardBody className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${toneMap[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
          <div className="truncate text-xl font-semibold">{value}</div>
          {hint ? <div className="text-xs text-text-secondary">{hint}</div> : null}
        </div>
      </CardBody>
    </Card>
  );
};

const TrendChart = ({ data }: { data: Array<{ month: string; revenue: number; expenses: number }> }) => {
  const { t } = useTranslation();
  const max = Math.max(1, ...data.flatMap((d) => [d.revenue, d.expenses]));
  return (
    <div>
      <div className="grid grid-cols-12 gap-2">
        {data.map((row) => (
          <div key={row.month} className="flex flex-col items-center gap-1">
            <div className="flex h-32 items-end gap-1">
              <div className="w-3 rounded-t bg-emerald-500" style={{ height: `${(row.revenue / max) * 100}%` }}
                title={`Rev ${row.revenue.toFixed(2)}`} />
              <div className="w-3 rounded-t bg-rose-500" style={{ height: `${(row.expenses / max) * 100}%` }}
                title={`Exp ${row.expenses.toFixed(2)}`} />
            </div>
            <div className="text-[10px] text-text-secondary">{row.month.slice(5)}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-500" /> {t('erp.dashboard.kpi.revenue')}</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-rose-500" /> {t('erp.dashboard.kpi.expenses')}</span>
      </div>
    </div>
  );
};

const InvoiceTable = ({
  rows,
}: {
  rows: Array<{ key: string; number: string; party: string; due: number; due_date: string | null; status: string }>;
}) => {
  const { t } = useTranslation();
  return (
    <table className="w-full text-sm">
      <thead className="bg-bg-muted/30 text-xs text-text-secondary">
        <tr>
          <th className="px-3 py-2 text-start">{t('erp.dashboard.invoice')}</th>
          <th className="px-3 py-2 text-start">{t('erp.dashboard.party')}</th>
          <th className="px-3 py-2 text-start">{t('erp.dashboard.due_date')}</th>
          <th className="px-3 py-2 text-end">{t('erp.dashboard.due')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className="border-t border-border">
            <td className="px-3 py-2 font-mono text-xs">{r.number}</td>
            <td className="px-3 py-2">{r.party}</td>
            <td className="px-3 py-2 font-mono text-xs text-text-secondary">{r.due_date ?? '—'}</td>
            <td className="px-3 py-2 text-end font-medium">{fmt(r.due)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const Empty = ({ text }: { text: string }) => (
  <div className="px-4 py-6 text-center text-sm text-text-secondary">{text}</div>
);
