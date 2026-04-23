import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, Plus, Wand2, X } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CenteredSpinner,
  DataTable, DateInput, Input, Modal, SearchSelect, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { bankAccountApi, bankReconApi, type BankStatement, type BankStatementLine } from '../api';

const fmt = (n: number | string) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STATUS_TONES = {
  draft: 'neutral', in_progress: 'info', reconciled: 'success',
} as const;

const LINE_STATUS_TONES = {
  unmatched: 'warning', matched: 'success', ignored: 'neutral',
} as const;

export const BankReconciliationPage = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const statements = useQuery({ queryKey: ['bank-recon'], queryFn: () => bankReconApi.list() });

  const columns: DataTableColumn<BankStatement>[] = [
    { key: 'bank_account', header: t('erp.recon.bank'),
      render: (r) => r.bank_account?.bank_name ?? '—' },
    { key: 'period', header: t('erp.recon.period'),
      render: (r) => `${r.period_start.slice(0, 10)} → ${r.period_end.slice(0, 10)}` },
    { key: 'opening_balance', header: t('erp.recon.opening'), align: 'end', numeric: true,
      render: (r) => fmt(r.opening_balance) },
    { key: 'closing_balance', header: t('erp.recon.closing'), align: 'end', numeric: true,
      render: (r) => fmt(r.closing_balance) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.recon.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.bank_reconciliation')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          {t('erp.recon.new_statement')}
        </Button>
      </div>

      <Card><CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={statements.data ?? []}
          rowKey={(r) => r.id}
          loading={statements.isLoading}
          exportFileName="bank-statements"
          actions={(row) => (
            <Button variant="ghost" size="sm" onClick={() => setDetailId(row.id)}>
              {t('common.view')}
            </Button>
          )}
        />
      </CardBody></Card>

      <StatementFormModal open={open} onClose={() => setOpen(false)}
        onSaved={(id) => { setOpen(false); setDetailId(id); statements.refetch(); }} />

      {detailId ? (
        <StatementDetailModal id={detailId} onClose={() => setDetailId(null)} />
      ) : null}
    </div>
  );
};

const StatementFormModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: (id: string) => void }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const banks = useQuery({ queryKey: ['bank-accounts'], queryFn: () => bankAccountApi.list(), enabled: open });

  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = today.slice(0, 8) + '01';
  const [form, setForm] = useState({
    bank_account_id: null as string | null,
    period_start: firstOfMonth,
    period_end: today,
    opening_balance: 0,
    closing_balance: 0,
    lines: '' as string,
  });

  const create = useMutation({
    mutationFn: () => {
      const parsedLines = form.lines.trim().split('\n').filter(Boolean).map((row) => {
        // Simple 4-field CSV: date,desc,debit,credit — forgiving parser.
        const [date, description, debit, credit] = row.split(',').map((s) => s.trim());
        return {
          transaction_date: date,
          description: description ?? '',
          debit: Number(debit) || 0,
          credit: Number(credit) || 0,
        };
      });
      return bankReconApi.create({
        bank_account_id: form.bank_account_id!,
        period_start: form.period_start,
        period_end: form.period_end,
        opening_balance: Number(form.opening_balance),
        closing_balance: Number(form.closing_balance),
        lines: parsedLines,
      });
    },
    onSuccess: (s) => onSaved(s.id),
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const bankOpts = useMemo(
    () => (banks.data ?? []).map((b) => ({ value: b.id, label: `${b.bank_name} — ${b.account_number}` })),
    [banks.data],
  );

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('erp.recon.new_statement')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="recon-form" loading={create.isPending}
          disabled={!form.bank_account_id}>{t('common.save')}</Button>
      </>}
    >
      <form id="recon-form" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
        className="grid gap-3 sm:grid-cols-2">
        <SearchSelect label={t('erp.recon.bank')} required value={form.bank_account_id}
          onChange={(v) => setForm({ ...form, bank_account_id: v })} options={bankOpts} />
        <div />
        <DateInput label={t('erp.recon.period_start')} required value={form.period_start}
          onChange={(e) => setForm({ ...form, period_start: e.target.value })} />
        <DateInput label={t('erp.recon.period_end')} required value={form.period_end}
          onChange={(e) => setForm({ ...form, period_end: e.target.value })} />
        <Input label={t('erp.recon.opening')} type="number" step="0.01" value={form.opening_balance}
          onChange={(e) => setForm({ ...form, opening_balance: Number(e.target.value) })} />
        <Input label={t('erp.recon.closing')} type="number" step="0.01" value={form.closing_balance}
          onChange={(e) => setForm({ ...form, closing_balance: Number(e.target.value) })} />
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-text-secondary">
            {t('erp.recon.lines_csv')}
          </label>
          <textarea
            rows={8}
            placeholder="2026-04-15,Wire in from ACME,0,10000&#10;2026-04-16,POS fee,35,0"
            className="w-full rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs"
            value={form.lines}
            onChange={(e) => setForm({ ...form, lines: e.target.value })}
          />
          <p className="mt-1 text-xs text-text-secondary">{t('erp.recon.lines_hint')}</p>
        </div>
      </form>
    </Modal>
  );
};

const StatementDetailModal = ({ id, onClose }: { id: string; onClose: () => void }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();

  const detail = useQuery({ queryKey: ['bank-recon-detail', id], queryFn: () => bankReconApi.show(id) });
  const summary = useQuery({ queryKey: ['bank-recon-summary', id], queryFn: () => bankReconApi.summary(id) });

  const refetchAll = async () => {
    await qc.invalidateQueries({ queryKey: ['bank-recon-detail', id] });
    await qc.invalidateQueries({ queryKey: ['bank-recon-summary', id] });
    await qc.invalidateQueries({ queryKey: ['bank-recon'] });
  };

  const autoMatch = useMutation({
    mutationFn: () => bankReconApi.autoMatch(id),
    onSuccess: async (s) => {
      toast.success(t('erp.recon.auto_matched', { matched: s.counts.matched, total: s.counts.matched + s.counts.unmatched + s.counts.ignored }));
      await refetchAll();
    },
  });
  const ignore = useMutation({
    mutationFn: (lineId: string) => bankReconApi.ignoreLine(lineId),
    onSuccess: refetchAll,
  });
  const finalize = useMutation({
    mutationFn: () => bankReconApi.finalize(id),
    onSuccess: async () => { toast.success(t('erp.recon.finalized')); await refetchAll(); },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { errors?: { lines?: string[] } } } })?.response?.data?.errors?.lines?.[0];
      toast.error(msg ?? t('common.save_failed', { defaultValue: 'Save failed.' }));
    },
  });

  const lineCols: DataTableColumn<BankStatementLine>[] = [
    { key: 'transaction_date', header: t('erp.recon.date'),
      render: (l) => String(l.transaction_date).slice(0, 10) },
    { key: 'description', header: t('erp.recon.description') },
    { key: 'debit', header: t('erp.recon.out'), align: 'end', numeric: true,
      render: (l) => Number(l.debit) ? fmt(l.debit) : '—' },
    { key: 'credit', header: t('erp.recon.in'), align: 'end', numeric: true,
      render: (l) => Number(l.credit) ? fmt(l.credit) : '—' },
    { key: 'status', header: t('common.status'),
      render: (l) => <Badge tone={LINE_STATUS_TONES[l.status]}>{t(`erp.recon.line_status.${l.status}`)}</Badge> },
  ];

  return (
    <Modal open={true} onClose={onClose} size="xl" title={t('erp.recon.statement_detail')}
      footer={<Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>}
    >
      {detail.isLoading || summary.isLoading ? <CenteredSpinner /> : detail.data ? (
        <div className="space-y-4">
          {summary.data ? (
            <div className="grid gap-3 sm:grid-cols-4">
              <Stat label={t('erp.recon.opening')} value={fmt(summary.data.opening_balance)} />
              <Stat label={t('erp.recon.closing')} value={fmt(summary.data.closing_balance)} />
              <Stat label={t('erp.recon.expected_closing')} value={fmt(summary.data.expected_closing)} />
              <Stat label={t('erp.recon.variance')} value={fmt(summary.data.variance)}
                tone={Math.abs(summary.data.variance) < 0.01 ? 'good' : 'bad'} />
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Button variant="outline" icon={<Wand2 className="h-4 w-4" />}
              onClick={() => autoMatch.mutate()} loading={autoMatch.isPending}
              disabled={detail.data.status === 'reconciled'}>
              {t('erp.recon.auto_match')}
            </Button>
            <Button icon={<Check className="h-4 w-4" />}
              onClick={() => finalize.mutate()} loading={finalize.isPending}
              disabled={detail.data.status === 'reconciled'
                || (summary.data && summary.data.counts.unmatched > 0)}>
              {t('erp.recon.finalize')}
            </Button>
            {detail.data.status === 'reconciled'
              ? <Badge tone="success">{t('erp.recon.status.reconciled')}</Badge>
              : null}
          </div>

          <Card><CardBody className="p-0">
            <DataTable
              columns={lineCols}
              rows={detail.data.lines ?? []}
              rowKey={(r) => r.id}
              actions={(line) => line.status === 'unmatched' ? (
                <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                  onClick={() => ignore.mutate(line.id)}
                  title={t('erp.recon.ignore')} aria-label={t('erp.recon.ignore')} />
              ) : null}
            />
          </CardBody></Card>
        </div>
      ) : null}
    </Modal>
  );
};

const Stat = ({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) => (
  <Card><CardBody>
    <div className="text-xs text-text-secondary">{label}</div>
    <div className={`text-xl font-semibold ${tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-rose-600' : ''}`}>
      {value}
    </div>
  </CardBody></Card>
);
