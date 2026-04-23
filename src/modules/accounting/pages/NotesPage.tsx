import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, Input, Select, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { NoteFormModal } from '../components/NoteFormModal';
import { noteApi } from '../api';
import type { Note } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Single page used for both debit and credit notes. Flip via the `kind` prop.
 */
export const NotesPage = ({ kind }: { kind: 'debit' | 'credit' }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const api = noteApi(kind);

  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  const q = useQuery({
    queryKey: [`${kind}-notes`, filters],
    queryFn: () => api.list(filters),
    placeholderData: (p) => p,
  });

  const save = useMutation({
    mutationFn: async (p: Record<string, unknown>) => editing ? api.update(editing.id, p) : api.create(p),
    onSuccess: async () => {
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      setOpen(false); setEditing(null);
      await qc.invalidateQueries({ queryKey: [`${kind}-notes`] });
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });
  const confirm = useMutation({
    mutationFn: (id: string) => api.confirm(id),
    onSuccess: async () => { toast.success(t(`erp.${kind === 'debit' ? 'dn' : 'cn'}.confirmed`));
      await qc.invalidateQueries({ queryKey: [`${kind}-notes`] }); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Failed.' })),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(id),
    onSuccess: async () => { toast.success(t(`erp.${kind === 'debit' ? 'dn' : 'cn'}.deleted`));
      await qc.invalidateQueries({ queryKey: [`${kind}-notes`] }); },
  });

  const kindKey = kind === 'debit' ? 'dn' : 'cn';
  const navKey = kind === 'debit' ? 'debit_notes' : 'credit_notes';

  const columns: DataTableColumn<Note>[] = [
    { key: 'note_number', header: t(`erp.${kindKey}.list.number`) },
    { key: 'date', header: t(`erp.${kindKey}.list.date`), render: (r) => r.date?.slice(0, 10) },
    { key: 'party', header: t(`erp.${kindKey}.list.party`),
      render: (r) => {
        const p = r.party_type === 'vendor' ? r.vendor : r.customer;
        if (!p) return '—';
        return `${language === 'ar' ? p.name_ar || p.name : p.name} (${t(`erp.note.party.${r.party_type}`)})`;
      } },
    { key: 'reason', header: t(`erp.${kindKey}.list.reason`), render: (r) => r.reason ?? '—' },
    { key: 'grand_total', header: t(`erp.${kindKey}.list.total`), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.grand_total)) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={r.status === 'confirmed' ? 'success' : r.status === 'applied' ? 'info' : 'neutral'}>
        {t(`erp.note.status.${r.status}`)}
      </Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t(`erp.nav.${navKey}`)}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t(`erp.${kindKey}.add`)}
        </Button>
      </div>

      <Card><CardBody className="p-0">
        <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
          <Select value={(filters.party_type as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, party_type: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.note.any_party')}</option>
            <option value="vendor">{t('erp.note.party.vendor')}</option>
            <option value="customer">{t('erp.note.party.customer')}</option>
          </Select>
          <Select value={(filters.status as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.note.any_status')}</option>
            <option value="draft">{t('erp.note.status.draft')}</option>
            <option value="confirmed">{t('erp.note.status.confirmed')}</option>
            <option value="applied">{t('erp.note.status.applied')}</option>
          </Select>
          <Input type="date" value={(filters.from_date as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, from_date: e.target.value || undefined, page: 1 }))} />
          <Input type="date" value={(filters.to_date as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, to_date: e.target.value || undefined, page: 1 }))} />
        </div>

        <DataTable
          columns={columns}
          rows={q.data?.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          pagination={q.data?.meta}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
          exportFileName={`${kind}-notes`}
          actions={(row) => (
            <>
              {row.status === 'draft' ? (
                <>
                  <Button variant="ghost" size="sm" icon={<CheckCircle className="h-3.5 w-3.5" />}
                    onClick={() => confirm.mutate(row.id)} aria-label={t('erp.note.actions.confirm')} title={t('erp.note.actions.confirm')} />
                  <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={async () => { const fresh = await api.show(row.id); setEditing(fresh); setOpen(true); }}
                    aria-label={t('common.edit')} />
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => { if (window.confirm(t(`erp.${kindKey}.confirm_delete`, { number: row.note_number }))) remove.mutate(row.id); }}
                    aria-label={t('common.delete')} />
                </>
              ) : null}
            </>
          )}
        />
      </CardBody></Card>

      <NoteFormModal
        kind={kind} open={open} initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};
