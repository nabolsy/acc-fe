import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateRangeFilter, Select, useToast,
  type DataTableColumn, type DateRange,
} from '../../../components/ui';
import { EntryFormModal } from '../components/EntryFormModal';
import { expenseApi } from '../api';
import type { Expense } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const ExpensesPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const q = useQuery({ queryKey: ['expenses', filters], queryFn: () => expenseApi.list(filters), placeholderData: (p) => p });

  const save = useMutation({
    mutationFn: async (p: Record<string, unknown>) =>
      editing ? expenseApi.update(editing.id, p) : expenseApi.create(p),
    onSuccess: async () => {
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      setOpen(false); setEditing(null);
      await qc.invalidateQueries({ queryKey: ['expenses'] });
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });
  const post = useMutation({
    mutationFn: (id: string) => expenseApi.post(id),
    onSuccess: async () => { toast.success(t('erp.exp.posted')); await qc.invalidateQueries({ queryKey: ['expenses'] }); },
    onError: () => toast.error(t('erp.exp.post_failed')),
  });
  const remove = useMutation({
    mutationFn: (id: string) => expenseApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.exp.deleted')); await qc.invalidateQueries({ queryKey: ['expenses'] }); },
  });

  const columns: DataTableColumn<Expense>[] = [
    { key: 'entry_number', header: t('erp.exp.list.number') },
    { key: 'date', header: t('erp.exp.list.date'), render: (r) => r.date?.slice(0, 10) },
    { key: 'category', header: t('erp.exp.list.category'), render: (r) => r.category?.name ?? '—' },
    { key: 'account', header: t('erp.exp.list.account'), render: (r) => r.account ? `${r.account.code} — ${r.account.name}` : '—' },
    { key: 'description', header: t('erp.exp.list.description'), render: (r) => r.description ?? '—' },
    { key: 'amount', header: t('erp.exp.list.amount'), align: 'end', numeric: true, render: (r) => fmt(Number(r.amount)) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={r.status === 'posted' ? 'success' : 'neutral'}>{t(`erp.entry.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.expenses')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.exp.add')}
        </Button>
      </div>

      <Card><CardBody className="p-0">
        <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
          <div className="min-w-[22rem]">
            <DateRangeFilter
              value={{ from: (filters.from_date as string) ?? null, to: (filters.to_date as string) ?? null }}
              onChange={(r: DateRange) => setFilters((f) => ({ ...f, from_date: r.from ?? undefined, to_date: r.to ?? undefined, page: 1 }))}
            />
          </div>
          <Select value={(filters.status as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.entry.any_status')}</option>
            <option value="draft">{t('erp.entry.status.draft')}</option>
            <option value="posted">{t('erp.entry.status.posted')}</option>
          </Select>
        </div>

        <DataTable
          columns={columns}
          rows={q.data?.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          pagination={q.data?.meta}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
          exportFileName="expenses"
          actions={(row) => (
            <>
              {row.status === 'draft' ? (
                <>
                  <Button variant="ghost" size="sm" icon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => post.mutate(row.id)} aria-label={t('erp.entry.actions.post')} title={t('erp.entry.actions.post')} />
                  <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => { setEditing(row); setOpen(true); }} aria-label={t('common.edit')} />
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t('erp.exp.confirm_delete', { number: row.entry_number }))) remove.mutate(row.id); }}
                    aria-label={t('common.delete')} />
                </>
              ) : null}
            </>
          )}
        />
      </CardBody></Card>

      <EntryFormModal
        kind="expense" open={open} initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};
