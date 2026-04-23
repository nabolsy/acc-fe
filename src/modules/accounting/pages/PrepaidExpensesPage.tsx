import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Calendar, CheckCircle, Plus, X } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateInput,
  Input, Modal, SearchSelect, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { coaApi, prepaidApi, type PrepaidExpense } from '../api';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STATUS_TONES = {
  draft: 'neutral', active: 'info', fully_amortized: 'success', cancelled: 'danger',
} as const;

export const PrepaidExpensesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [runOpen, setRunOpen] = useState(false);

  const q = useQuery({ queryKey: ['prepaid-expenses'], queryFn: () => prepaidApi.list() });

  const activate = useMutation({
    mutationFn: (id: string) => prepaidApi.activate(id),
    onSuccess: async () => { toast.success(t('erp.prepaid.activated')); await qc.invalidateQueries(); },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => prepaidApi.cancel(id),
    onSuccess: async () => { toast.success(t('erp.prepaid.cancelled')); await qc.invalidateQueries(); },
  });

  const columns: DataTableColumn<PrepaidExpense>[] = [
    { key: 'reference', header: t('erp.prepaid.list.reference') },
    { key: 'description', header: t('erp.prepaid.list.description'),
      render: (r) => language === 'ar' ? r.description_ar : r.description },
    { key: 'start_date', header: t('erp.prepaid.list.start'), render: (r) => r.start_date?.slice(0, 10) },
    { key: 'end_date', header: t('erp.prepaid.list.end'), render: (r) => r.end_date?.slice(0, 10) },
    { key: 'total_amount', header: t('erp.prepaid.list.total'), align: 'end', numeric: true, render: (r) => fmt(Number(r.total_amount)) },
    { key: 'monthly_amount', header: t('erp.prepaid.list.monthly'), align: 'end', numeric: true, render: (r) => fmt(Number(r.monthly_amount)) },
    { key: 'amortized_to_date', header: t('erp.prepaid.list.amortized'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.amortized_to_date)) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.prepaid.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.prepaid_expenses')}</h1>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Calendar className="h-4 w-4" />} onClick={() => setRunOpen(true)}>
            {t('erp.prepaid.run_amortization')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            {t('erp.prepaid.add')}
          </Button>
        </div>
      </div>

      <Card><CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={q.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          exportFileName="prepaid-expenses"
          actions={(row) => (
            <>
              {row.status === 'draft' ? (
                <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                  onClick={() => activate.mutate(row.id)}
                  aria-label={t('erp.prepaid.actions.activate')} title={t('erp.prepaid.actions.activate')} />
              ) : null}
              {['draft', 'active'].includes(row.status) ? (
                <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.prepaid.confirm_cancel'))) cancel.mutate(row.id); }}
                  aria-label={t('erp.prepaid.actions.cancel')} title={t('erp.prepaid.actions.cancel')} />
              ) : null}
            </>
          )}
        />
      </CardBody></Card>

      <PrepaidFormModal open={open} onClose={() => setOpen(false)}
        onSaved={async () => { setOpen(false); await qc.invalidateQueries(); }} />

      <RunAmortizationModal open={runOpen} onClose={() => setRunOpen(false)}
        onDone={async () => await qc.invalidateQueries()} />
    </div>
  );
};

const PrepaidFormModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list(), enabled: open });

  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    reference: '', description: '', description_ar: '',
    start_date: today, period_months: 12, total_amount: 0,
    prepaid_account_id: null as string | null,
    expense_account_id: null as string | null,
  });

  const prepaidOpts = useMemo(
    () => (coa.data ?? []).filter((a) => a.code?.startsWith('1'))
      .map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })),
    [coa.data],
  );
  const expenseOpts = useMemo(
    () => (coa.data ?? []).filter((a) => a.account_type?.category === 'expenses')
      .map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })),
    [coa.data],
  );

  const create = useMutation({
    mutationFn: () => prepaidApi.create(form),
    onSuccess: () => onSaved(),
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const monthly = form.period_months > 0 ? form.total_amount / form.period_months : 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.prepaid_account_id || !form.expense_account_id || form.total_amount <= 0) return;
    create.mutate();
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('erp.prepaid.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="prep-form" loading={create.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="prep-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.prepaid.form.reference')} required value={form.reference}
          onChange={(e) => setForm({ ...form, reference: e.target.value })} />
        <DateInput label={t('erp.prepaid.form.start_date')} required value={form.start_date}
          onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
        <Input label={t('erp.prepaid.form.description')} required value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <Input label={t('erp.prepaid.form.description_ar')} required dir="rtl" value={form.description_ar}
          onChange={(e) => setForm({ ...form, description_ar: e.target.value })} />
        <Input label={t('erp.prepaid.form.period_months')} type="number" min={1} max={600} required
          value={form.period_months} onChange={(e) => setForm({ ...form, period_months: Number(e.target.value) })} />
        <Input label={t('erp.prepaid.form.total_amount')} type="number" step="0.01" min={0} required
          value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: Number(e.target.value) })} />
        <SearchSelect label={t('erp.prepaid.form.prepaid_account')} required value={form.prepaid_account_id}
          onChange={(v) => setForm({ ...form, prepaid_account_id: v })} options={prepaidOpts} />
        <SearchSelect label={t('erp.prepaid.form.expense_account')} required value={form.expense_account_id}
          onChange={(v) => setForm({ ...form, expense_account_id: v })} options={expenseOpts} />
        <div className="sm:col-span-2 rounded-md border border-border bg-bg-muted/20 px-3 py-2 text-xs text-text-secondary">
          {t('erp.prepaid.form.monthly_preview', { amount: fmt(monthly), count: form.period_months })}
        </div>
      </form>
    </Modal>
  );
};

const RunAmortizationModal = ({
  open, onClose, onDone,
}: { open: boolean; onClose: () => void; onDone: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));

  const run = useMutation({
    mutationFn: () => prepaidApi.postAmortization(period),
    onSuccess: async (d) => {
      toast.success(t('erp.prepaid.amortization_posted', { count: d.posted_count, period: d.period }));
      onClose();
      await onDone();
    },
    onError: () => toast.error(t('erp.prepaid.amortization_failed')),
  });

  return (
    <Modal open={open} onClose={onClose} size="sm" title={t('erp.prepaid.run_amortization')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={() => run.mutate()} loading={run.isPending}>{t('erp.prepaid.post_for_period')}</Button>
      </>}
    >
      <div className="space-y-2">
        <p className="text-sm text-text-secondary">{t('erp.prepaid.run_hint')}</p>
        <Input label={t('erp.prepaid.period')} type="month" value={period}
          onChange={(e) => setPeriod(e.target.value)} />
      </div>
    </Modal>
  );
};
