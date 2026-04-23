import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, DateInput, Input, Modal, Select, Textarea } from '../../../components/ui';
import type {
  DepreciationMethod, FixedAsset, FixedAssetCategory, StoreFixedAssetPayload,
} from '../types';

const CATEGORIES: FixedAssetCategory[] = [
  'buildings', 'vehicles', 'machinery', 'equipment',
  'computers', 'furniture', 'other',
];

const METHODS: DepreciationMethod[] = ['straight_line', 'double_declining'];

export const FixedAssetFormModal = ({
  open, initial, onClose, onSubmit, submitting,
}: {
  open: boolean;
  initial: FixedAsset | null;
  onClose: () => void;
  onSubmit: (payload: StoreFixedAssetPayload) => Promise<void>;
  submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState<StoreFixedAssetPayload>({
    name: '', name_ar: '', category: 'equipment',
    purchase_date: today, purchase_cost: 0, salvage_value: 0,
    useful_life_months: 60, depreciation_method: 'straight_line',
  });

  useEffect(() => {
    if (!open) return;
    setForm(initial ? {
      name: initial.name, name_ar: initial.name_ar,
      description: initial.description ?? null,
      category: initial.category,
      purchase_date: initial.purchase_date?.slice(0, 10),
      purchase_cost: Number(initial.purchase_cost),
      salvage_value: Number(initial.salvage_value),
      useful_life_months: initial.useful_life_months,
      depreciation_method: initial.depreciation_method,
      notes: initial.notes,
    } : {
      name: '', name_ar: '', description: null, category: 'equipment',
      purchase_date: today, purchase_cost: 0, salvage_value: 0,
      useful_life_months: 60, depreciation_method: 'straight_line',
      notes: null,
    });
  }, [open, initial]);  // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof StoreFixedAssetPayload>(k: K, v: StoreFixedAssetPayload[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      description: form.description || null,
      notes: form.notes || null,
    });
  };

  // Live preview of monthly depreciation (straight-line).
  const monthlySL = form.useful_life_months > 0
    ? Math.max(0, (Number(form.purchase_cost) - Number(form.salvage_value ?? 0)) / form.useful_life_months)
    : 0;

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={initial ? t('erp.fa.edit') : t('erp.fa.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="fa-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="fa-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.fa.form.name')} required value={form.name}
          onChange={(e) => set('name', e.target.value)} />
        <Input label={t('erp.fa.form.name_ar')} required dir="rtl" value={form.name_ar}
          onChange={(e) => set('name_ar', e.target.value)} />
        <Select label={t('erp.fa.form.category')} value={form.category}
          onChange={(e) => set('category', e.target.value as FixedAssetCategory)}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`erp.fa.category.${c}`)}</option>)}
        </Select>
        <DateInput label={t('erp.fa.form.purchase_date')} required value={form.purchase_date}
          onChange={(e) => set('purchase_date', e.target.value)} />
        <Input label={t('erp.fa.form.purchase_cost')} type="number" step="0.01" min={0} required
          value={form.purchase_cost} onChange={(e) => set('purchase_cost', Number(e.target.value))} />
        <Input label={t('erp.fa.form.salvage_value')} type="number" step="0.01" min={0}
          value={form.salvage_value ?? 0}
          onChange={(e) => set('salvage_value', Number(e.target.value))} />
        <Input label={t('erp.fa.form.useful_life_months')} type="number" min={1} max={1200} required
          value={form.useful_life_months}
          onChange={(e) => set('useful_life_months', Number(e.target.value))} />
        <Select label={t('erp.fa.form.method')} value={form.depreciation_method ?? 'straight_line'}
          onChange={(e) => set('depreciation_method', e.target.value as DepreciationMethod)}>
          {METHODS.map((m) => <option key={m} value={m}>{t(`erp.fa.method.${m}`)}</option>)}
        </Select>
        <div className="sm:col-span-2 rounded-md border border-border bg-bg-muted/20 px-3 py-2 text-xs text-text-secondary">
          {t('erp.fa.form.preview_monthly_sl', {
            amount: monthlySL.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            defaultValue: `Straight-line preview — ${monthlySL.toFixed(2)}/mo over ${form.useful_life_months} months.`,
          })}
        </div>
        <Textarea label={t('erp.fa.form.description')} value={form.description ?? ''}
          onChange={(e) => set('description', e.target.value)} />
        <Textarea label={t('erp.fa.form.notes')} value={form.notes ?? ''}
          onChange={(e) => set('notes', e.target.value)} />
      </form>
    </Modal>
  );
};
