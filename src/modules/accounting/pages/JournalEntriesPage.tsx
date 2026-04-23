import { useState, useMemo, useEffect, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight, Plus, Trash2, Check } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateRangeFilter, Input, Modal, Select, Textarea, useToast,
  type DataTableColumn, type DateRange,
} from '../../../components/ui';
import { coaApi, journalEntryApi } from '../api';
import type { JournalEntry, StoreJournalEntryPayload } from '../types';

const REF_TYPES = ['manual', 'sales_invoice', 'purchase_invoice', 'stock_transfer', 'production',
  'bank_transfer', 'payment', 'revenue', 'expense', 'debit_note', 'credit_note'];

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const JournalEntriesPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['journal-entries', filters],
    queryFn: () => journalEntryApi.list(filters),
    placeholderData: (p) => p,
  });

  const expanded = useMemo(
    () => query.data?.data.find((r) => r.id === expandedId) ?? null,
    [query.data, expandedId],
  );

  const post = useMutation({
    mutationFn: (id: string) => journalEntryApi.post(id),
    onSuccess: async () => { toast.success(t('erp.je.posted')); await qc.invalidateQueries({ queryKey: ['journal-entries'] }); },
    onError: () => toast.error(t('erp.je.post_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => journalEntryApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.je.deleted')); await qc.invalidateQueries({ queryKey: ['journal-entries'] }); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Failed.' })),
  });

  const columns: DataTableColumn<JournalEntry>[] = [
    { key: 'exp', header: '',
      render: (r) => <button onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}>
        {expandedId === r.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button> },
    { key: 'journal_number', header: t('erp.je.list.number') },
    { key: 'date', header: t('erp.je.list.date'), render: (r) => r.date },
    { key: 'reference_type', header: t('erp.je.list.ref'),
      render: (r) => <Badge tone="neutral">{t(`erp.je.ref.${r.reference_type}`, { defaultValue: r.reference_type })}</Badge> },
    { key: 'description', header: t('erp.je.list.description'), render: (r) => r.description ?? '—' },
    { key: 'total_debit', header: t('erp.je.list.debit'), align: 'end', numeric: true, render: (r) => fmt(r.total_debit) },
    { key: 'total_credit', header: t('erp.je.list.credit'), align: 'end', numeric: true, render: (r) => fmt(r.total_credit) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={r.status === 'posted' ? 'success' : 'neutral'}>{t(`erp.je.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.journal_entries')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('erp.je.add')}</Button>
      </div>

      <Card><CardBody className="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <div className="min-w-[22rem]">
            <DateRangeFilter
              value={{ from: (filters.from_date as string) ?? null, to: (filters.to_date as string) ?? null }}
              onChange={(r: DateRange) => setFilters((f) => ({ ...f, from_date: r.from ?? undefined, to_date: r.to ?? undefined, page: 1 }))}
            />
          </div>
          <Select value={(filters.reference_type as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, reference_type: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.je.list.any_ref')}</option>
            {REF_TYPES.map((rt) => <option key={rt} value={rt}>{t(`erp.je.ref.${rt}`, { defaultValue: rt })}</option>)}
          </Select>
          <Select value={(filters.status as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.je.list.any_status')}</option>
            <option value="draft">{t('erp.je.status.draft')}</option>
            <option value="posted">{t('erp.je.status.posted')}</option>
          </Select>
        </div>

        <DataTable
          columns={columns}
          rows={query.data?.data ?? []}
          rowKey={(r) => r.id}
          loading={query.isLoading}
          pagination={query.data?.meta}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
          exportFileName="journal-entries"
          actions={(row) => (
            <>
              {row.status === 'draft' ? (
                <>
                  <Button variant="ghost" size="sm" icon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => post.mutate(row.id)} aria-label={t('erp.je.actions.post')} title={t('erp.je.actions.post')} />
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.je.confirm_delete', { number: row.journal_number }))) remove.mutate(row.id); }}
                    aria-label={t('common.delete')} />
                </>
              ) : null}
            </>
          )}
        />
        {expanded && expanded.lines ? (
          <div className="border-t border-border bg-bg-muted/30 p-3">
            <div className="mb-2 text-sm font-medium">{expanded.journal_number} — {expanded.description ?? ''}</div>
            <table className="w-full text-xs">
              <thead className="text-text-secondary"><tr>
                <th className="px-2 py-1 text-start">{t('erp.je.line.account')}</th>
                <th className="px-2 py-1 text-end">{t('erp.je.line.debit')}</th>
                <th className="px-2 py-1 text-end">{t('erp.je.line.credit')}</th>
                <th className="px-2 py-1 text-start">{t('erp.je.line.description')}</th>
              </tr></thead>
              <tbody>
                {expanded.lines.map((l, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-2 py-1 font-mono">{l.account?.code} {l.account?.name}</td>
                    <td className="px-2 py-1 text-end">{(l.debit ?? 0) > 0 ? fmt(l.debit) : '—'}</td>
                    <td className="px-2 py-1 text-end">{(l.credit ?? 0) > 0 ? fmt(l.credit) : '—'}</td>
                    <td className="px-2 py-1">{l.description ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </CardBody></Card>

      <JournalEntryFormModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={async () => {
          setOpen(false);
          await qc.invalidateQueries({ queryKey: ['journal-entries'] });
        }}
      />
    </div>
  );
};

const JournalEntryFormModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list(), enabled: open });
  const [form, setForm] = useState<StoreJournalEntryPayload>({
    date: new Date().toISOString().slice(0, 10),
    description: '',
    description_ar: '',
    post_immediately: false,
    lines: [{ account_id: '', debit: 0, credit: 0, description: '' }, { account_id: '', debit: 0, credit: 0, description: '' }],
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      date: new Date().toISOString().slice(0, 10),
      description: '', description_ar: '',
      post_immediately: false,
      lines: [{ account_id: '', debit: 0, credit: 0, description: '' }, { account_id: '', debit: 0, credit: 0, description: '' }],
    });
  }, [open]);

  const totals = useMemo(() => {
    const d = form.lines.reduce((s, l) => s + Number(l.debit || 0), 0);
    const c = form.lines.reduce((s, l) => s + Number(l.credit || 0), 0);
    return { d, c, balanced: Math.abs(d - c) < 0.0001 };
  }, [form.lines]);

  const create = useMutation({
    mutationFn: (payload: StoreJournalEntryPayload) => journalEntryApi.create(payload),
    onSuccess: async () => {
      toast.success(t('erp.je.saved'));
      await onSaved();
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err && 'response' in err
        ? (err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } }).response?.data
        : null;
      toast.error(msg?.message ?? Object.values(msg?.errors ?? {}).flat().join(' ') ?? 'Failed');
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!totals.balanced || totals.d === 0) {
      toast.error(t('erp.je.unbalanced', { d: totals.d.toFixed(2), c: totals.c.toFixed(2) }));
      return;
    }
    create.mutate({
      ...form,
      lines: form.lines.filter((l) => l.account_id && (Number(l.debit) > 0 || Number(l.credit) > 0)),
    });
  };

  const setLine = (i: number, patch: Partial<StoreJournalEntryPayload['lines'][number]>) => {
    setForm((f) => ({ ...f, lines: f.lines.map((l, idx) => idx === i ? { ...l, ...patch } : l) }));
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('erp.je.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="je-form" loading={create.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="je-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('erp.je.form.date')} type="date" required value={form.date ?? ''}
            onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <label className="flex items-center gap-2 self-end text-sm">
            <input type="checkbox" checked={!!form.post_immediately}
              onChange={(e) => setForm({ ...form, post_immediately: e.target.checked })} />
            {t('erp.je.form.post_now')}
          </label>
          <Textarea label={t('erp.je.form.description')} value={form.description ?? ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Textarea label={t('erp.je.form.description_ar')} value={form.description_ar ?? ''} dir="rtl"
            onChange={(e) => setForm({ ...form, description_ar: e.target.value })} />
        </div>

        <div className="rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-bg-muted/30 text-xs text-text-secondary">
              <tr>
                <th className="px-2 py-2 text-start">{t('erp.je.line.account')}</th>
                <th className="px-2 py-2 text-end">{t('erp.je.line.debit')}</th>
                <th className="px-2 py-2 text-end">{t('erp.je.line.credit')}</th>
                <th className="px-2 py-2 text-start">{t('erp.je.line.description')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {form.lines.map((l, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-2 py-1">
                    <Select value={l.account_id ?? ''} onChange={(e) => setLine(i, { account_id: e.target.value })}>
                      <option value="">—</option>
                      {(coa.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                    </Select>
                  </td>
                  <td className="px-2 py-1"><Input type="number" step="0.01" min={0} value={l.debit ?? 0}
                    onChange={(e) => setLine(i, { debit: Number(e.target.value) })} /></td>
                  <td className="px-2 py-1"><Input type="number" step="0.01" min={0} value={l.credit ?? 0}
                    onChange={(e) => setLine(i, { credit: Number(e.target.value) })} /></td>
                  <td className="px-2 py-1"><Input value={l.description ?? ''}
                    onChange={(e) => setLine(i, { description: e.target.value })} /></td>
                  <td className="px-2 py-1">
                    {form.lines.length > 2 ? (
                      <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} type="button"
                        onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }))} />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-bg-muted/30 text-sm font-medium">
                <td className="px-2 py-2 text-end">{t('erp.je.totals')}</td>
                <td className="px-2 py-2 text-end">{fmt(totals.d)}</td>
                <td className="px-2 py-2 text-end">{fmt(totals.c)}</td>
                <td colSpan={2} className="px-2 py-2">
                  <Badge tone={totals.balanced ? 'success' : 'danger'}>
                    {totals.balanced ? t('erp.je.balanced') : t('erp.je.unbalanced_short')}
                  </Badge>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <Button variant="outline" type="button" icon={<Plus className="h-4 w-4" />}
          onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, { account_id: '', debit: 0, credit: 0, description: '' }] }))}>
          {t('erp.je.form.add_line')}
        </Button>
      </form>
    </Modal>
  );
};
