import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CardHeader, CenteredSpinner,
  Input, Modal, SearchSelect, Select, useToast,
} from '../../../components/ui';
import { budgetApi, coaApi } from '../api';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const BudgetsPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();

  const [category, setCategory] = useState<'expenses' | 'revenue'>('expenses');
  const today = new Date().toISOString().slice(0, 7);
  const [fromPeriod, setFromPeriod] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 5);
    return d.toISOString().slice(0, 7);
  });
  const [toPeriod, setToPeriod] = useState(today);
  const [open, setOpen] = useState(false);

  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list() });
  const report = useQuery({
    queryKey: ['budget-report', category, fromPeriod, toPeriod],
    queryFn: () => budgetApi.report({ category, from_period: fromPeriod, to_period: toPeriod }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => budgetApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.budget.deleted')); await qc.invalidateQueries(); },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.budgets')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          {t('erp.budget.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-end gap-3">
          <Input type="month" label={t('erp.budget.from_period')} value={fromPeriod}
            onChange={(e) => setFromPeriod(e.target.value)} />
          <Input type="month" label={t('erp.budget.to_period')} value={toPeriod}
            onChange={(e) => setToPeriod(e.target.value)} />
          <Select label={t('erp.budget.category')} value={category}
            onChange={(e) => setCategory(e.target.value as 'revenue' | 'expenses')}>
            <option value="expenses">{t('erp.acct.category.expenses')}</option>
            <option value="revenue">{t('erp.acct.category.revenue')}</option>
          </Select>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t('erp.budget.report_title')}
          subtitle={report.data ? t('erp.budget.report_sub', {
            totalBudget: fmt(report.data.total_budget),
            totalActual: fmt(report.data.total_actual),
            variance: fmt(report.data.total_variance),
          }) : ''} />
        <CardBody className="p-0">
          {report.isLoading ? <CenteredSpinner /> : (
            <table className="w-full text-sm">
              <thead className="bg-bg-muted/30 text-xs text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.budget.account')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.budget.budget')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.budget.actual')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.budget.variance')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.budget.pct')}</th>
                </tr>
              </thead>
              <tbody>
                {(report.data?.rows ?? []).length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-text-secondary">{t('common.no_data')}</td></tr>
                ) : report.data?.rows.map((r) => (
                  <tr key={r.account_id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <span className="me-2 font-mono text-xs text-text-secondary">{r.code}</span>
                      {r.name}
                    </td>
                    <td className="px-3 py-2 text-end">{fmt(r.budget)}</td>
                    <td className="px-3 py-2 text-end">{fmt(r.actual)}</td>
                    <td className={`px-3 py-2 text-end font-medium ${r.variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {fmt(r.variance)}
                    </td>
                    <td className="px-3 py-2 text-end text-xs">
                      {r.variance_pct !== null ? (
                        <Badge tone={r.variance_pct >= 0 ? 'success' : 'danger'}>{r.variance_pct}%</Badge>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <BudgetLines onRemove={(id) => { if (window.confirm(t('erp.budget.confirm_delete'))) remove.mutate(id); }} />

      <AddBudgetModal
        open={open} accounts={coa.data ?? []}
        onClose={() => setOpen(false)}
        onSaved={async () => { setOpen(false); await qc.invalidateQueries(); toast.success(t('common.saved', { defaultValue: 'Saved.' })); }}
      />
    </div>
  );
};

const BudgetLines = ({ onRemove }: { onRemove: (id: string) => void }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['budgets'], queryFn: () => budgetApi.list() });
  return (
    <Card>
      <CardHeader title={t('erp.budget.lines_title')} />
      <CardBody className="p-0">
        {q.isLoading ? <CenteredSpinner /> : (q.data?.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-text-secondary">{t('erp.budget.no_lines')}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-bg-muted/30 text-xs text-text-secondary">
              <tr>
                <th className="px-3 py-2 text-start">{t('erp.budget.period')}</th>
                <th className="px-3 py-2 text-start">{t('erp.budget.account')}</th>
                <th className="px-3 py-2 text-end">{t('erp.budget.amount')}</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {q.data?.map((b) => (
                <tr key={b.id} className="border-t border-border">
                  <td className="px-3 py-2 font-mono text-xs">{b.period}</td>
                  <td className="px-3 py-2">
                    <span className="me-2 font-mono text-xs text-text-secondary">{b.account?.code}</span>
                    {b.account?.name}
                  </td>
                  <td className="px-3 py-2 text-end">{fmt(b.amount)}</td>
                  <td className="px-3 py-2 text-end">
                    <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => onRemove(b.id)} aria-label={t('common.delete')} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </CardBody>
    </Card>
  );
};

const AddBudgetModal = ({
  open, accounts, onClose, onSaved,
}: {
  open: boolean;
  accounts: Array<{ id: string; code: string; name: string; name_ar: string; account_type?: { category: string } }>;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [form, setForm] = useState({ account_id: null as string | null, period: new Date().toISOString().slice(0, 7), amount: 0 });

  const options = useMemo(
    () => accounts
      .filter((a) => ['revenue', 'expenses'].includes(a.account_type?.category ?? ''))
      .map((a) => ({ value: a.id, label: `${a.code} — ${a.name}`, keywords: a.name_ar })),
    [accounts],
  );

  const create = useMutation({
    mutationFn: () => budgetApi.create({
      account_id: form.account_id!, period: form.period, amount: form.amount,
    }),
    onSuccess: () => onSaved(),
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.account_id || form.amount <= 0) return;
    create.mutate();
  };

  return (
    <Modal open={open} onClose={onClose} size="sm" title={t('erp.budget.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="bud-form" loading={create.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="bud-form" onSubmit={submit} className="space-y-3">
        <SearchSelect label={t('erp.budget.account')} required value={form.account_id}
          onChange={(v) => setForm({ ...form, account_id: v })} options={options} />
        <Input type="month" required label={t('erp.budget.period')} value={form.period}
          onChange={(e) => setForm({ ...form, period: e.target.value })} />
        <Input type="number" required step="0.01" min={0} label={t('erp.budget.amount')}
          value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
      </form>
    </Modal>
  );
};
