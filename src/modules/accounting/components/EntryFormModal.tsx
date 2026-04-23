import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Button, Input, Modal, Select, Textarea } from '../../../components/ui';
import { bankAccountApi, categoryApi, coaApi } from '../api';
import type { Revenue, Expense } from '../types';

/**
 * Shared form for Revenue and Expense draft creation/update. Only the
 * category key + allowed account categories differ.
 *   - revenue: category='revenue' accounts, uses `revenue_category_id`
 *   - expense: category in ['expenses', 'assets'] accounts, uses `expense_category_id`
 */
export const EntryFormModal = <K extends 'revenue' | 'expense'>({
  kind, open, initial, onClose, onSubmit, submitting,
}: {
  kind: K;
  open: boolean;
  initial?: (K extends 'revenue' ? Revenue : Expense) | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
  submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const catApi = categoryApi(kind);
  const categories = useQuery({ queryKey: [`${kind}-categories`], queryFn: () => catApi.list(), enabled: open });
  const accounts = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list(), enabled: open });
  const banks = useQuery({ queryKey: ['bank-accounts'], queryFn: () => bankAccountApi.list(), enabled: open });

  const filteredAccounts = (accounts.data ?? []).filter((a) =>
    kind === 'revenue' ? a.account_type?.category === 'revenue' : a.account_type?.category === 'expenses');

  const [form, setForm] = useState<Record<string, unknown>>({});
  useEffect(() => {
    if (!open) return;
    setForm(initial ? {
      date: (initial as { date: string }).date?.slice(0, 10),
      [`${kind}_category_id`]: kind === 'revenue'
        ? (initial as Revenue).revenue_category_id
        : (initial as Expense).expense_category_id,
      account_id: (initial as { account_id: string }).account_id,
      bank_account_id: (initial as { bank_account_id: string | null }).bank_account_id,
      description: (initial as { description: string | null }).description,
      description_ar: (initial as { description_ar: string | null }).description_ar,
      amount: (initial as { amount: number }).amount,
    } : {
      date: new Date().toISOString().slice(0, 10),
      [`${kind}_category_id`]: '', account_id: '', bank_account_id: null,
      description: '', description_ar: '', amount: 0,
    });
  }, [open, initial, kind]);

  const set = (patch: Record<string, unknown>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ ...form, amount: Number(form.amount ?? 0), bank_account_id: form.bank_account_id || null });
  };

  const isRev = kind === 'revenue';

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={initial ? (isRev ? t('erp.rev.edit') : t('erp.exp.edit')) : (isRev ? t('erp.rev.add') : t('erp.exp.add'))}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="entry-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="entry-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.entry.date')} type="date" required value={String(form.date ?? '')} onChange={(e) => set({ date: e.target.value })} />
        <Input label={t('erp.entry.amount')} type="number" step="0.01" min={0} required
          value={Number(form.amount ?? 0)} onChange={(e) => set({ amount: Number(e.target.value) })} />
        <Select label={isRev ? t('erp.rev.category') : t('erp.exp.category')} required
          value={String(form[`${kind}_category_id`] ?? '')}
          onChange={(e) => set({ [`${kind}_category_id`]: e.target.value })}>
          <option value="">—</option>
          {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select label={t('erp.entry.account')} required value={String(form.account_id ?? '')}
          onChange={(e) => set({ account_id: e.target.value })}>
          <option value="">—</option>
          {filteredAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
        </Select>
        <Select label={t('erp.entry.bank')} value={String(form.bank_account_id ?? '')}
          onChange={(e) => set({ bank_account_id: e.target.value || null })}>
          <option value="">—</option>
          {(banks.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.bank_name}</option>)}
        </Select>
        <Input label={t('erp.entry.description')} value={String(form.description ?? '')} onChange={(e) => set({ description: e.target.value })} />
        <Textarea label={t('erp.entry.description_ar')} dir="rtl" value={String(form.description_ar ?? '')}
          onChange={(e) => set({ description_ar: e.target.value })} />
      </form>
    </Modal>
  );
};
