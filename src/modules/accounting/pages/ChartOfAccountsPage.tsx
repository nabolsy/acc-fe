import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2, Upload } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CardHeader,
  Input, Modal, Select, useToast,
} from '../../../components/ui';
import { ImportModal } from '../../../components/ImportModal';
import { useLanguage } from '../../../contexts/LanguageContext';
import { accountTypeApi, coaApi } from '../api';
import type { AccountCategory, AccountType, ChartOfAccount } from '../types';

const CATEGORY_ORDER: AccountCategory[] = ['assets', 'liabilities', 'equity', 'revenue', 'expenses'];

export const ChartOfAccountsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<Record<AccountCategory, boolean>>({
    assets: true, liabilities: true, equity: true, revenue: true, expenses: true,
  });
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<ChartOfAccount | null>(null);

  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list() });
  const types = useQuery({ queryKey: ['account-types'], queryFn: () => accountTypeApi.list() });

  const grouped = useMemo(() => {
    const byCat: Record<AccountCategory, ChartOfAccount[]> = {
      assets: [], liabilities: [], equity: [], revenue: [], expenses: [],
    };
    (coa.data ?? []).forEach((a) => {
      const cat = a.account_type?.category;
      if (cat) byCat[cat].push(a);
    });
    return byCat;
  }, [coa.data]);

  const save = useMutation({
    mutationFn: async (p: Partial<ChartOfAccount>) =>
      editing ? coaApi.update(editing.id, p) : coaApi.create(p),
    onSuccess: async () => {
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      setOpen(false); setEditing(null);
      await qc.invalidateQueries({ queryKey: ['coa'] });
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const remove = useMutation({
    mutationFn: (id: string) => coaApi.delete(id),
    onSuccess: async () => {
      toast.success(t('erp.coa.deleted'));
      await qc.invalidateQueries({ queryKey: ['coa'] });
    },
    onError: () => toast.error(t('erp.coa.delete_failed')),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.chart_of_accounts')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<Upload className="h-4 w-4" />} onClick={() => setImportOpen(true)}>
            {t('common.import')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
            {t('erp.coa.add')}
          </Button>
        </div>
      </div>

      {CATEGORY_ORDER.map((cat) => (
        <Card key={cat}>
          <CardHeader
            title={
              <button onClick={() => setExpanded((e) => ({ ...e, [cat]: !e[cat] }))}
                className="flex items-center gap-2">
                {expanded[cat] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                {t(`erp.acct.category.${cat}`)}
                <Badge tone="neutral">{grouped[cat].length}</Badge>
              </button>
            }
          />
          {expanded[cat] ? (
            <CardBody className="p-0">
              {grouped[cat].length === 0 ? (
                <div className="px-5 py-4 text-sm text-text-secondary">{t('common.no_data')}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-bg-muted/30 text-xs uppercase text-text-secondary">
                    <tr>
                      <th className="px-4 py-2 text-start">{t('erp.coa.list.code')}</th>
                      <th className="px-4 py-2 text-start">{t('erp.coa.list.name')}</th>
                      <th className="px-4 py-2 text-start">{t('erp.coa.list.type')}</th>
                      <th className="px-4 py-2 text-start">{t('erp.coa.list.normal')}</th>
                      <th className="px-4 py-2 text-end">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grouped[cat].map((a) => (
                      <tr key={a.id} className="border-t border-border">
                        <td className="px-4 py-2 font-mono text-xs">{a.code}</td>
                        <td className="px-4 py-2">{language === 'ar' ? a.name_ar || a.name : a.name}</td>
                        <td className="px-4 py-2">
                          {a.account_type ? (language === 'ar' ? a.account_type.name_ar : a.account_type.name) : '—'}
                        </td>
                        <td className="px-4 py-2">
                          <Badge tone={a.account_type?.normal_balance === 'debit' ? 'info' : 'warning'}>
                            {t(`erp.acct.normal.${a.account_type?.normal_balance ?? 'debit'}`)}
                          </Badge>
                        </td>
                        <td className="px-4 py-2 text-end">
                          <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                            onClick={() => { setEditing(a); setOpen(true); }} aria-label={t('common.edit')} />
                          <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                            onClick={() => { if (window.confirm(t('erp.coa.confirm_delete', { code: a.code }))) remove.mutate(a.id); }}
                            aria-label={t('common.delete')} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          ) : null}
        </Card>
      ))}

      <AccountFormModal
        open={open}
        initial={editing}
        types={types.data ?? []}
        accounts={coa.data ?? []}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        module="coa"
        title={t('erp.coa.add')}
        onDone={() => qc.invalidateQueries({ queryKey: ['coa'] })}
      />
    </div>
  );
};

const AccountFormModal = ({
  open, initial, types, accounts, onClose, onSubmit, submitting,
}: {
  open: boolean;
  initial: ChartOfAccount | null;
  types: AccountType[];
  accounts: ChartOfAccount[];
  onClose: () => void;
  onSubmit: (p: Partial<ChartOfAccount>) => Promise<void>;
  submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<Partial<ChartOfAccount>>({
    code: '', name: '', name_ar: '', account_type_id: '', parent_account_id: null, is_active: true,
  });

  useEffect(() => {
    if (!open) return;
    setForm(initial ? {
      code: initial.code, name: initial.name, name_ar: initial.name_ar,
      account_type_id: initial.account_type_id, parent_account_id: initial.parent_account_id,
      is_active: initial.is_active,
    } : { code: '', name: '', name_ar: '', account_type_id: types[0]?.id ?? '', parent_account_id: null, is_active: true });
  }, [open, initial, types]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ ...form, parent_account_id: form.parent_account_id || null });
  };

  return (
    <Modal open={open} onClose={onClose} size="md"
      title={initial ? t('erp.coa.edit') : t('erp.coa.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="coa-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="coa-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.coa.form.code')} required value={form.code ?? ''} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <Select label={t('erp.coa.form.type')} required value={form.account_type_id ?? ''}
          onChange={(e) => setForm({ ...form, account_type_id: e.target.value })}>
          <option value="">—</option>
          {types.map((tp) => <option key={tp.id} value={tp.id}>{tp.code} — {tp.name}</option>)}
        </Select>
        <Input label={t('erp.coa.form.name')} required value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label={t('erp.coa.form.name_ar')} required value={form.name_ar ?? ''} dir="rtl"
          onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
        <Select label={t('erp.coa.form.parent')} value={form.parent_account_id ?? ''}
          onChange={(e) => setForm({ ...form, parent_account_id: e.target.value || null })}>
          <option value="">—</option>
          {accounts.filter((a) => a.id !== initial?.id).map((a) => (
            <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
          ))}
        </Select>
        <label className="flex items-center gap-2 self-end">
          <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
          {t('common.active')}
        </label>
      </form>
    </Modal>
  );
};
