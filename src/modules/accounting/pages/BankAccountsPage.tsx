import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CenteredSpinner, Input, Modal, Select, useToast,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { bankAccountApi, coaApi } from '../api';
import type { BankAccount, ChartOfAccount } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mask = (n: string) => n.length > 4 ? `•••• ${n.slice(-4)}` : n;

export const BankAccountsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccount | null>(null);

  const q = useQuery({ queryKey: ['bank-accounts'], queryFn: () => bankAccountApi.list() });
  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list() });

  const save = useMutation({
    mutationFn: async (p: Partial<BankAccount>) => editing ? bankAccountApi.update(editing.id, p) : bankAccountApi.create(p),
    onSuccess: async () => { toast.success(t('common.saved', { defaultValue: 'Saved.' })); setOpen(false); setEditing(null); await qc.invalidateQueries({ queryKey: ['bank-accounts'] }); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });
  const remove = useMutation({
    mutationFn: (id: string) => bankAccountApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.bank.deactivated')); await qc.invalidateQueries({ queryKey: ['bank-accounts'] }); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Failed.' })),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.bank_accounts')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>{t('erp.bank.add')}</Button>
      </div>

      {q.isLoading ? <CenteredSpinner /> : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(q.data ?? []).map((b) => (
            <Card key={b.id}>
              <CardBody>
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-6 w-6 text-blue-600" />
                    <div>
                      <div className="font-semibold">{language === 'ar' ? b.bank_name_ar || b.bank_name : b.bank_name}</div>
                      <div className="font-mono text-xs text-text-secondary">{mask(b.account_number)}</div>
                    </div>
                  </div>
                  <Badge tone={b.is_active ? 'success' : 'neutral'}>
                    {b.is_active ? t('common.active') : t('common.inactive')}
                  </Badge>
                </div>
                <div className="mb-3 text-xs text-text-secondary">{b.account_name}</div>
                <div className="mb-4 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold">{fmt(Number(b.current_balance))}</span>
                  <span className="text-xs text-text-secondary">{b.currency}</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => { setEditing(b); setOpen(true); }}>
                    {t('common.edit')}
                  </Button>
                  <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                    disabled={!b.is_active}
                    onClick={() => { if (window.confirm(t('erp.bank.confirm_delete', { name: b.bank_name }))) remove.mutate(b.id); }}>
                    {t('common.delete')}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <BankAccountFormModal
        open={open} initial={editing} coa={coa.data ?? []}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};

const BankAccountFormModal = ({
  open, initial, coa, onClose, onSubmit, submitting,
}: {
  open: boolean; initial: BankAccount | null; coa: ChartOfAccount[];
  onClose: () => void; onSubmit: (p: Partial<BankAccount>) => Promise<void>; submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<Partial<BankAccount>>({
    bank_name: '', bank_name_ar: '', account_number: '', account_name: '',
    currency: 'EGP', gl_account_id: null, is_active: true,
  });

  useEffect(() => {
    if (!open) return;
    setForm(initial ? {
      bank_name: initial.bank_name, bank_name_ar: initial.bank_name_ar,
      account_number: initial.account_number, account_name: initial.account_name,
      currency: initial.currency, gl_account_id: initial.gl_account_id,
      is_active: initial.is_active,
    } : { bank_name: '', bank_name_ar: '', account_number: '', account_name: '', currency: 'EGP', gl_account_id: null, is_active: true });
  }, [open, initial]);

  // Narrow CoA to 1xxx (cash/bank/current assets).
  const bankishAccounts = coa.filter((a) => a.code.startsWith('10') || a.code.startsWith('11'));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  return (
    <Modal open={open} onClose={onClose} size="md"
      title={initial ? t('erp.bank.edit') : t('erp.bank.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="bank-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="bank-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.bank.form.bank_name')} required value={form.bank_name ?? ''} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
        <Input label={t('erp.bank.form.bank_name_ar')} required dir="rtl" value={form.bank_name_ar ?? ''} onChange={(e) => setForm({ ...form, bank_name_ar: e.target.value })} />
        <Input label={t('erp.bank.form.account_number')} required value={form.account_number ?? ''} onChange={(e) => setForm({ ...form, account_number: e.target.value })} />
        <Input label={t('erp.bank.form.account_name')} required value={form.account_name ?? ''} onChange={(e) => setForm({ ...form, account_name: e.target.value })} />
        <Input label={t('erp.bank.form.currency')} value={form.currency ?? 'EGP'} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
        <Select label={t('erp.bank.form.gl_account')} value={form.gl_account_id ?? ''}
          onChange={(e) => setForm({ ...form, gl_account_id: e.target.value || null })}>
          <option value="">—</option>
          {bankishAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
        </Select>
      </form>
    </Modal>
  );
};
