import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Play, Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateInput,
  Input, Modal, Select, SearchSelect, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import {
  coaApi, costCenterApi, recurringJournalApi,
  type RecurringJournal,
} from '../api';

const fmt = (n: number | string) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const RecurringJournalsPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const list = useQuery({ queryKey: ['recurring-journals'], queryFn: () => recurringJournalApi.list() });

  const run = useMutation({
    mutationFn: () => recurringJournalApi.run(),
    onSuccess: async (d) => {
      toast.success(t('erp.recurring.ran', { count: d.posted_count }));
      await qc.invalidateQueries();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => recurringJournalApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.recurring.deactivated')); await qc.invalidateQueries(); },
  });

  const columns: DataTableColumn<RecurringJournal>[] = [
    { key: 'name', header: t('erp.recurring.name') },
    { key: 'frequency', header: t('erp.recurring.frequency'),
      render: (r) => <Badge tone="info">{t(`erp.recurring.freq.${r.frequency}`)}</Badge> },
    { key: 'next_run_date', header: t('erp.recurring.next_run'),
      render: (r) => r.next_run_date?.slice(0, 10) },
    { key: 'last_run_date', header: t('erp.recurring.last_run'),
      render: (r) => r.last_run_date ? r.last_run_date.slice(0, 10) : '—' },
    { key: 'is_active', header: t('common.status'),
      render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>
        {t(r.is_active ? 'common.active' : 'common.inactive')}
      </Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.recurring_journals')}</h1>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Play className="h-4 w-4" />} loading={run.isPending}
            onClick={() => run.mutate()}>
            {t('erp.recurring.run_due')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            {t('erp.recurring.add')}
          </Button>
        </div>
      </div>

      <Card><CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(r) => r.id}
          loading={list.isLoading}
          exportFileName="recurring-journals"
          actions={(row) => (
            <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => { if (window.confirm(t('erp.recurring.confirm_delete'))) remove.mutate(row.id); }}
              aria-label={t('common.delete')} title={t('common.delete')} />
          )}
        />
      </CardBody></Card>

      <RecurringFormModal open={open} onClose={() => setOpen(false)}
        onSaved={async () => { setOpen(false); await qc.invalidateQueries(); }} />
    </div>
  );
};

const RecurringFormModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list(), enabled: open });
  const ccs = useQuery({ queryKey: ['cost-centers'], queryFn: () => costCenterApi.list(), enabled: open });

  const today = new Date().toISOString().slice(0, 10);
  const emptyLine = { account_id: null as string | null, cost_center_id: null as string | null,
    debit: 0, credit: 0, description: '' };
  const [form, setForm] = useState({
    name: '', name_ar: '',
    frequency: 'monthly' as 'monthly' | 'quarterly' | 'yearly',
    start_date: today, next_run_date: today, end_date: '',
    description: '',
    lines: [structuredClone(emptyLine), structuredClone(emptyLine)],
  });

  const coaOpts = useMemo(
    () => (coa.data ?? []).map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })),
    [coa.data],
  );
  const ccOpts = useMemo(
    () => (ccs.data ?? []).map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` })),
    [ccs.data],
  );

  const [totalDr, totalCr] = form.lines.reduce(
    ([d, c], l) => [d + (Number(l.debit) || 0), c + (Number(l.credit) || 0)],
    [0, 0],
  );
  const balanced = Math.abs(totalDr - totalCr) < 0.0001 && totalDr > 0;

  const create = useMutation({
    mutationFn: () => recurringJournalApi.create({
      name: form.name,
      name_ar: form.name_ar || undefined,
      frequency: form.frequency,
      start_date: form.start_date,
      next_run_date: form.next_run_date,
      end_date: form.end_date || undefined,
      description: form.description || undefined,
      lines: form.lines
        .filter((l) => l.account_id && (Number(l.debit) > 0 || Number(l.credit) > 0))
        .map((l) => ({
          account_id: l.account_id!,
          cost_center_id: l.cost_center_id ?? undefined,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description || undefined,
        })),
    }),
    onSuccess: () => onSaved(),
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!balanced || !form.name) return;
    create.mutate();
  };

  return (
    <Modal open={open} onClose={onClose} size="xl" title={t('erp.recurring.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="recur-form" loading={create.isPending} disabled={!balanced || !form.name}>
          {t('common.save')}
        </Button>
      </>}
    >
      <form id="recur-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('erp.recurring.name')} required value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label={t('erp.recurring.name_ar')} dir="rtl" value={form.name_ar}
            onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
          <Select label={t('erp.recurring.frequency')} value={form.frequency}
            onChange={(e) => setForm({ ...form, frequency: e.target.value as typeof form.frequency })}>
            <option value="monthly">{t('erp.recurring.freq.monthly')}</option>
            <option value="quarterly">{t('erp.recurring.freq.quarterly')}</option>
            <option value="yearly">{t('erp.recurring.freq.yearly')}</option>
          </Select>
          <DateInput label={t('erp.recurring.start_date')} required value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <DateInput label={t('erp.recurring.next_run')} value={form.next_run_date}
            onChange={(e) => setForm({ ...form, next_run_date: e.target.value })} />
          <DateInput label={t('erp.recurring.end_date')} value={form.end_date}
            onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <div className="font-medium text-sm">{t('erp.recurring.lines')}</div>
            <Button type="button" variant="ghost" size="sm" icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setForm({ ...form, lines: [...form.lines, structuredClone(emptyLine)] })}>
              {t('erp.recurring.add_line')}
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-text-secondary">
                <tr>
                  <th className="text-start py-2 pr-2">{t('erp.recurring.account')}</th>
                  <th className="text-start py-2 pr-2">{t('erp.recurring.cost_center')}</th>
                  <th className="text-end py-2 pr-2">{t('erp.recurring.debit')}</th>
                  <th className="text-end py-2 pr-2">{t('erp.recurring.credit')}</th>
                  <th className="text-start py-2 pr-2">{t('erp.recurring.line_description')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {form.lines.map((line, idx) => (
                  <tr key={idx} className="border-t border-border">
                    <td className="py-1 pr-2 min-w-[16rem]">
                      <SearchSelect value={line.account_id}
                        onChange={(v) => {
                          const next = [...form.lines]; next[idx] = { ...line, account_id: v };
                          setForm({ ...form, lines: next });
                        }}
                        options={coaOpts} />
                    </td>
                    <td className="py-1 pr-2 min-w-[14rem]">
                      <SearchSelect value={line.cost_center_id}
                        onChange={(v) => {
                          const next = [...form.lines]; next[idx] = { ...line, cost_center_id: v };
                          setForm({ ...form, lines: next });
                        }}
                        options={ccOpts} />
                    </td>
                    <td className="py-1 pr-2 w-28">
                      <Input type="number" step="0.01" min={0} value={line.debit}
                        onChange={(e) => {
                          const next = [...form.lines];
                          next[idx] = { ...line, debit: Number(e.target.value), credit: 0 };
                          setForm({ ...form, lines: next });
                        }} />
                    </td>
                    <td className="py-1 pr-2 w-28">
                      <Input type="number" step="0.01" min={0} value={line.credit}
                        onChange={(e) => {
                          const next = [...form.lines];
                          next[idx] = { ...line, credit: Number(e.target.value), debit: 0 };
                          setForm({ ...form, lines: next });
                        }} />
                    </td>
                    <td className="py-1 pr-2">
                      <Input value={line.description}
                        onChange={(e) => {
                          const next = [...form.lines];
                          next[idx] = { ...line, description: e.target.value };
                          setForm({ ...form, lines: next });
                        }} />
                    </td>
                    <td className="py-1">
                      {form.lines.length > 2 ? (
                        <Button type="button" variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                          onClick={() => {
                            const next = form.lines.filter((_, i) => i !== idx);
                            setForm({ ...form, lines: next });
                          }} />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border font-semibold">
                  <td className="py-2" colSpan={2}>{t('erp.recurring.totals')}</td>
                  <td className="py-2 text-end pr-2">{fmt(totalDr)}</td>
                  <td className="py-2 text-end pr-2">{fmt(totalCr)}</td>
                  <td className="py-2" colSpan={2}>
                    {balanced ? (
                      <Badge tone="success">{t('erp.recurring.balanced')}</Badge>
                    ) : (
                      <Badge tone="warning">{t('erp.recurring.unbalanced')}</Badge>
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </form>
    </Modal>
  );
};
