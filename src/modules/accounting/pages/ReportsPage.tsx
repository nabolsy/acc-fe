import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  Badge, BranchFilter, Button, Card, CardBody, CardHeader, CenteredSpinner,
  DateRangeFilter, SearchSelect, Tabs,
  type DateRange,
} from '../../../components/ui';
import { coaApi, reportsApi } from '../api';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Tab = 'journal' | 'trial_balance' | 'general_ledger' | 'account_statement'
  | 'account_balance' | 'balance_sheet' | 'profit_loss' | 'cash_flow' | 'expense';

export const ReportsPage = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('trial_balance');
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [accountId, setAccountId] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<string | ''>('');

  const filters = useMemo(
    () => ({
      from_date: range.from || undefined,
      to_date: range.to || undefined,
      branch_id: branchId || undefined,
    }),
    [range.from, range.to, branchId],
  );
  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list() });
  const accountOptions = useMemo(
    () => (coa.data ?? []).map((a) => ({ value: a.id, label: `${a.code} — ${a.name}`, keywords: a.name_ar })),
    [coa.data],
  );

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'trial_balance', label: t('erp.report.trial_balance') },
    { key: 'balance_sheet', label: t('erp.report.balance_sheet') },
    { key: 'profit_loss', label: t('erp.report.profit_loss') },
    { key: 'general_ledger', label: t('erp.report.general_ledger') },
    { key: 'account_statement', label: t('erp.report.account_statement') },
    { key: 'account_balance', label: t('erp.report.account_balance') },
    { key: 'cash_flow', label: t('erp.report.cash_flow') },
    { key: 'expense', label: t('erp.report.expense') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.reports')}</h1>

      <Card>
        <CardBody className="flex flex-wrap items-end gap-3">
          <DateRangeFilter
            value={range}
            onChange={setRange}
            label={t('erp.report.period', { defaultValue: 'Period' })}
            className="min-w-[22rem]"
          />
          <BranchFilter value={branchId} onChange={setBranchId} />
          {tab === 'account_statement' ? (
            <div className="min-w-[20rem]">
              <SearchSelect
                label={t('erp.report.account')}
                value={accountId}
                onChange={setAccountId}
                options={accountOptions}
                placeholder={t('erp.report.pick_account')}
              />
            </div>
          ) : null}
          <Button variant="outline" onClick={() => { setRange({ from: null, to: null }); setAccountId(null); setBranchId(''); }}>
            {t('erp.report.clear')}
          </Button>
        </CardBody>
      </Card>

      <Card>
        <div className="border-b border-border">
          <Tabs<Tab>
            tabs={tabs.map((x) => ({ value: x.key, label: x.label }))}
            value={tab}
            onChange={(id) => setTab(id)}
          />
        </div>
        <CardBody>
          {tab === 'trial_balance' && <TrialBalancePanel filters={filters} />}
          {tab === 'balance_sheet' && <BalanceSheetPanel filters={filters} />}
          {tab === 'profit_loss' && <PLPanel filters={filters} />}
          {tab === 'general_ledger' && <GLPanel filters={filters} />}
          {tab === 'account_statement' && <StatementPanel accountId={accountId ?? ''} filters={filters} />}
          {tab === 'account_balance' && <BalancePanel filters={filters} />}
          {tab === 'cash_flow' && <CashFlowPanel filters={filters} />}
          {tab === 'expense' && <ExpensePanel filters={filters} />}
          {tab === 'journal' && null}
        </CardBody>
      </Card>
    </div>
  );
};

const TrialBalancePanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['tb', filters], queryFn: () => reportsApi.trialBalance(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  return (
    <div className="space-y-2">
      <div className="flex justify-end"><Badge tone={d.balanced ? 'success' : 'danger'}>
        {d.balanced ? t('erp.report.balanced') : t('erp.report.unbalanced')}
      </Badge></div>
      <table className="w-full text-sm">
        <thead className="bg-bg-muted/30 text-xs text-text-secondary">
          <tr>
            <th className="px-3 py-2 text-start">{t('erp.coa.list.code')}</th>
            <th className="px-3 py-2 text-start">{t('erp.coa.list.name')}</th>
            <th className="px-3 py-2 text-end">{t('erp.report.debit')}</th>
            <th className="px-3 py-2 text-end">{t('erp.report.credit')}</th>
          </tr>
        </thead>
        <tbody>
          {d.rows.map((r) => (
            <tr key={r.account_id} className="border-t border-border">
              <td className="px-3 py-2 font-mono text-xs">{r.code}</td>
              <td className="px-3 py-2">{r.name}</td>
              <td className="px-3 py-2 text-end">{r.balance_debit > 0 ? fmt(r.balance_debit) : '—'}</td>
              <td className="px-3 py-2 text-end">{r.balance_credit > 0 ? fmt(r.balance_credit) : '—'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-border bg-bg-muted/30 text-sm font-medium">
            <td colSpan={2} className="px-3 py-2 text-end">{t('erp.report.total')}</td>
            <td className="px-3 py-2 text-end">{fmt(d.total_debit)}</td>
            <td className="px-3 py-2 text-end">{fmt(d.total_credit)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

const BalanceSheetPanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['bs', filters], queryFn: () => reportsApi.balanceSheet(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  const Block = ({ title, rows, total, tone }: { title: string; rows: typeof d.assets; total: number; tone: 'info' | 'warning' | 'success' }) => (
    <div>
      <div className="flex items-center justify-between border-b border-border px-3 py-2 font-medium">
        <span>{title}</span><Badge tone={tone}>{fmt(total)}</Badge>
      </div>
      {rows.length === 0 ? <div className="px-3 py-2 text-sm text-text-secondary">—</div> :
        rows.map((r) => (
          <div key={`${r.account_id ?? r.code}`} className="flex justify-between px-3 py-1 text-sm">
            <span><span className="font-mono text-xs text-text-secondary">{r.code}</span> {r.name}</span>
            <span>{fmt(r.balance)}</span>
          </div>
        ))}
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-secondary">{t('erp.report.as_of')} {d.as_of}</span>
        <Badge tone={d.balanced ? 'success' : 'danger'}>
          {d.balanced ? t('erp.report.balanced') : t('erp.report.unbalanced')}
        </Badge>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Block title={t('erp.acct.category.assets')} rows={d.assets} total={d.total_assets} tone="info" />
        <div className="space-y-4">
          <Block title={t('erp.acct.category.liabilities')} rows={d.liabilities} total={d.total_liabilities} tone="warning" />
          <Block title={t('erp.acct.category.equity')} rows={d.equity} total={d.total_equity} tone="success" />
        </div>
      </div>
    </div>
  );
};

const PLPanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['pl', filters], queryFn: () => reportsApi.profitLoss(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardBody><div className="text-xs text-text-secondary">{t('erp.acct.kpi.revenue')}</div>
          <div className="text-xl font-semibold text-emerald-600">{fmt(d.total_revenue)}</div></CardBody></Card>
        <Card><CardBody><div className="text-xs text-text-secondary">{t('erp.acct.kpi.expenses')}</div>
          <div className="text-xl font-semibold text-rose-600">{fmt(d.total_expenses)}</div></CardBody></Card>
        <Card><CardBody><div className="text-xs text-text-secondary">{t('erp.acct.kpi.net_profit')}</div>
          <div className={'text-xl font-semibold ' + (d.net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
            {fmt(d.net_profit)}</div></CardBody></Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <CardHeader title={t('erp.acct.kpi.revenue')} />
          {d.revenue.map((r) => (<div key={r.code} className="flex justify-between px-3 py-1 text-sm">
            <span><span className="font-mono text-xs text-text-secondary">{r.code}</span> {r.name}</span>
            <span className="text-emerald-600">{fmt(r.amount)}</span>
          </div>))}
        </div>
        <div>
          <CardHeader title={t('erp.acct.kpi.expenses')} />
          {d.expenses.map((r) => (<div key={r.code} className="flex justify-between px-3 py-1 text-sm">
            <span><span className="font-mono text-xs text-text-secondary">{r.code}</span> {r.name}</span>
            <span className="text-rose-600">{fmt(r.amount)}</span>
          </div>))}
        </div>
      </div>
    </div>
  );
};

const GLPanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['gl', filters], queryFn: () => reportsApi.generalLedger(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  return (
    <div className="space-y-4">
      {d.groups.map((g) => (
        <div key={g.account_id} className="rounded-md border border-border">
          <div className="flex items-center justify-between border-b border-border bg-bg-muted/30 px-3 py-2 text-sm font-medium">
            <span><span className="font-mono text-xs">{g.code}</span> {g.name}</span>
            <span className="text-xs">D {fmt(g.total_debit)} / C {fmt(g.total_credit)}</span>
          </div>
          <table className="w-full text-xs">
            <thead className="text-text-secondary"><tr>
              <th className="px-3 py-1 text-start">{t('erp.je.list.number')}</th>
              <th className="px-3 py-1 text-start">{t('erp.je.list.date')}</th>
              <th className="px-3 py-1 text-end">{t('erp.report.debit')}</th>
              <th className="px-3 py-1 text-end">{t('erp.report.credit')}</th>
            </tr></thead>
            <tbody>
              {g.lines.map((l, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-1 font-mono">{l.journal_number}</td>
                  <td className="px-3 py-1">{l.date}</td>
                  <td className="px-3 py-1 text-end">{l.debit > 0 ? fmt(l.debit) : '—'}</td>
                  <td className="px-3 py-1 text-end">{l.credit > 0 ? fmt(l.credit) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};

const StatementPanel = ({ accountId, filters }: { accountId: string; filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({
    queryKey: ['statement', accountId, filters],
    queryFn: () => reportsApi.accountStatement(accountId, filters),
    enabled: !!accountId,
  });
  if (!accountId) return <div className="text-sm text-text-secondary">{t('erp.report.pick_account')}</div>;
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold"><span className="font-mono text-xs">{d.account.code}</span> {d.account.name}</h3>
        <span className="text-sm">{t('erp.report.opening')}: <strong>{fmt(d.opening_balance)}</strong></span>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-bg-muted/30 text-xs text-text-secondary"><tr>
          <th className="px-3 py-2 text-start">{t('erp.je.list.number')}</th>
          <th className="px-3 py-2 text-start">{t('erp.je.list.date')}</th>
          <th className="px-3 py-2 text-start">{t('erp.je.line.description')}</th>
          <th className="px-3 py-2 text-end">{t('erp.report.debit')}</th>
          <th className="px-3 py-2 text-end">{t('erp.report.credit')}</th>
          <th className="px-3 py-2 text-end">{t('erp.report.running')}</th>
        </tr></thead>
        <tbody>
          {d.rows.map((r, i) => (
            <tr key={i} className="border-t border-border">
              <td className="px-3 py-2 font-mono text-xs">{r.journal_number}</td>
              <td className="px-3 py-2">{r.date}</td>
              <td className="px-3 py-2">{r.description ?? '—'}</td>
              <td className="px-3 py-2 text-end">{r.debit > 0 ? fmt(r.debit) : '—'}</td>
              <td className="px-3 py-2 text-end">{r.credit > 0 ? fmt(r.credit) : '—'}</td>
              <td className="px-3 py-2 text-end font-medium">{fmt(r.running_balance)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr className="border-t border-border bg-bg-muted/30 text-sm font-medium">
          <td colSpan={5} className="px-3 py-2 text-end">{t('erp.report.closing')}</td>
          <td className="px-3 py-2 text-end">{fmt(d.closing_balance)}</td>
        </tr></tfoot>
      </table>
    </div>
  );
};

const BalancePanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['account-balance', filters], queryFn: () => reportsApi.accountBalance(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  return (
    <table className="w-full text-sm">
      <thead className="bg-bg-muted/30 text-xs text-text-secondary"><tr>
        <th className="px-3 py-2 text-start">{t('erp.coa.list.code')}</th>
        <th className="px-3 py-2 text-start">{t('erp.coa.list.name')}</th>
        <th className="px-3 py-2 text-start">{t('erp.coa.list.type')}</th>
        <th className="px-3 py-2 text-end">{t('erp.report.balance')}</th>
      </tr></thead>
      <tbody>
        {d.rows.map((r) => (
          <tr key={r.account_id} className="border-t border-border">
            <td className="px-3 py-2 font-mono text-xs">{r.code}</td>
            <td className="px-3 py-2">{r.name}</td>
            <td className="px-3 py-2"><Badge tone="neutral">{t(`erp.acct.category.${r.category}`)}</Badge></td>
            <td className="px-3 py-2 text-end font-medium">{fmt(r.balance)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const CashFlowPanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['cashflow', filters], queryFn: () => reportsApi.cashFlow(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  const Section = ({ title, rows, total }: { title: string; rows: typeof d.operating; total: number }) => (
    <div className="rounded-md border border-border">
      <div className="flex items-center justify-between border-b border-border bg-bg-muted/30 px-3 py-2 font-medium">
        <span>{title}</span><span>{fmt(total)}</span>
      </div>
      {rows.length === 0 ? <div className="px-3 py-2 text-sm text-text-secondary">—</div> :
        <table className="w-full text-xs">
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-border">
                <td className="px-3 py-1 font-mono">{r.journal_number}</td>
                <td className="px-3 py-1">{r.date}</td>
                <td className="px-3 py-1">{r.description ?? r.reference_type}</td>
                <td className={'px-3 py-1 text-end ' + (r.amount >= 0 ? 'text-emerald-600' : 'text-rose-600')}>{fmt(r.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>}
    </div>
  );
  return (
    <div className="space-y-3">
      <Section title={t('erp.report.cash_flow_operating')} rows={d.operating} total={d.operating_total} />
      <Section title={t('erp.report.cash_flow_investing')} rows={d.investing} total={d.investing_total} />
      <Section title={t('erp.report.cash_flow_financing')} rows={d.financing} total={d.financing_total} />
      <div className="flex items-center justify-between rounded-md border border-border bg-bg-muted/30 px-3 py-2 text-sm font-medium">
        <span>{t('erp.report.cash_flow_net')}</span><span>{fmt(d.net_change)}</span>
      </div>
    </div>
  );
};

const ExpensePanel = ({ filters }: { filters: Record<string, unknown> }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['expense-report', filters], queryFn: () => reportsApi.expenseReport(filters) });
  if (q.isLoading) return <CenteredSpinner />;
  const d = q.data;
  if (!d) return null;
  return (
    <div className="space-y-3">
      <div className="text-sm">{t('erp.report.total')}: <strong>{fmt(d.total)}</strong></div>
      <div className="space-y-2">
        {d.by_category.map((c) => (
          <div key={c.name}>
            <div className="flex justify-between text-sm">
              <span>{c.name}</span>
              <span>{fmt(c.amount)} ({c.percent}%)</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded bg-bg-muted">
              <div className="h-full bg-rose-500" style={{ width: `${Math.min(c.percent, 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
