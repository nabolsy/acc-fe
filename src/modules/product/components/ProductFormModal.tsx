import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  Button,
  FormSection,
  Input,
  Modal,
  Select,
  Tabs,
  Textarea,
} from '../../../components/ui';
import { categoryApi, taxApi, unitApi } from '../api';
import type {
  Product,
  ProductType,
  StoreProductPayload,
  ValuationMethod,
} from '../types';

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: Product | null;
  onSubmit: (payload: StoreProductPayload) => Promise<unknown>;
  submitting?: boolean;
  errors?: Record<string, string> | null;
}

type TabValue = 'general' | 'pricing' | 'inventory';

const empty = (): StoreProductPayload => ({
  name: '',
  name_ar: '',
  sku: '',
  barcode: null,
  category_id: null,
  type: 'storable',
  unit_of_measure_id: null,
  purchase_price: 0,
  sale_price: 0,
  tax_id: null,
  valuation_method: 'avco',
  reorder_point: 0,
  reorder_quantity: 0,
  image_url: null,
  description: null,
  description_ar: null,
  is_active: true,
});

export const ProductFormModal = ({
  open, onClose, initial, onSubmit, submitting, errors,
}: ProductFormModalProps) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabValue>('general');
  const [form, setForm] = useState<StoreProductPayload>(empty());

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryApi.list,
    enabled: open,
  });
  const { data: units = [] } = useQuery({
    queryKey: ['units'],
    queryFn: unitApi.list,
    enabled: open,
  });
  const { data: taxes = [] } = useQuery({
    queryKey: ['taxes'],
    queryFn: taxApi.list,
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    setTab('general');
    setForm(
      initial
        ? {
            name: initial.name,
            name_ar: initial.name_ar,
            sku: initial.sku,
            barcode: initial.barcode ?? null,
            category_id: initial.category_id,
            type: initial.type,
            unit_of_measure_id: initial.unit_of_measure_id,
            purchase_price: initial.purchase_price,
            sale_price: initial.sale_price,
            tax_id: initial.tax_id,
            valuation_method: initial.valuation_method,
            reorder_point: initial.reorder_point,
            reorder_quantity: initial.reorder_quantity,
            image_url: initial.image_url,
            description: initial.description,
            description_ar: initial.description_ar,
            is_active: initial.is_active,
          }
        : empty(),
    );
  }, [open, initial]);

  const set = <K extends keyof StoreProductPayload>(key: K, value: StoreProductPayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      barcode: form.barcode || null,
      image_url: form.image_url || null,
      description: form.description || null,
      description_ar: form.description_ar || null,
    });
  };

  const tabs = [
    { value: 'general' as const, label: t('erp.products.form.tabs.general') },
    { value: 'pricing' as const, label: t('erp.products.form.tabs.pricing') },
    { value: 'inventory' as const, label: t('erp.products.form.tabs.inventory') },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? t('erp.products.edit') : t('erp.products.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="product-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} className="space-y-5">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />

        {tab === 'general' ? (
          <FormSection title={t('erp.products.form.tabs.general')}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={t('erp.products.form.name')}
                required
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                error={errors?.name}
              />
              <Input
                label={t('erp.products.form.name_ar')}
                required
                value={form.name_ar}
                onChange={(e) => set('name_ar', e.target.value)}
                dir="rtl"
                error={errors?.name_ar}
              />
              <Input
                label={t('erp.products.form.sku')}
                required
                value={form.sku}
                onChange={(e) => set('sku', e.target.value)}
                error={errors?.sku}
              />
              <Input
                label={t('erp.products.form.barcode')}
                value={form.barcode ?? ''}
                onChange={(e) => set('barcode', e.target.value || null)}
                error={errors?.barcode}
              />
              <Select
                label={t('erp.products.form.category')}
                value={form.category_id ?? ''}
                onChange={(e) => set('category_id', e.target.value || null)}
              >
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <Select
                label={t('erp.products.form.type')}
                required
                value={form.type}
                onChange={(e) => set('type', e.target.value as ProductType)}
              >
                <option value="storable">{t('erp.products.form.types.storable')}</option>
                <option value="consumable">{t('erp.products.form.types.consumable')}</option>
                <option value="service">{t('erp.products.form.types.service')}</option>
              </Select>
              <Select
                label={t('erp.products.form.unit')}
                value={form.unit_of_measure_id ?? ''}
                onChange={(e) => set('unit_of_measure_id', e.target.value || null)}
              >
                <option value="">—</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.abbreviation})
                  </option>
                ))}
              </Select>
              <Input
                label={t('erp.products.form.image_url')}
                value={form.image_url ?? ''}
                onChange={(e) => set('image_url', e.target.value || null)}
                hint="https://…"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Textarea
                label={t('erp.products.form.description')}
                value={form.description ?? ''}
                onChange={(e) => set('description', e.target.value || null)}
              />
              <Textarea
                label={t('erp.products.form.description_ar')}
                value={form.description_ar ?? ''}
                onChange={(e) => set('description_ar', e.target.value || null)}
                dir="rtl"
              />
            </div>
          </FormSection>
        ) : null}

        {tab === 'pricing' ? (
          <FormSection title={t('erp.products.form.tabs.pricing')}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label={t('erp.products.form.purchase_price')}
                type="number"
                step="0.0001"
                min={0}
                required
                value={form.purchase_price}
                onChange={(e) => set('purchase_price', Number(e.target.value))}
              />
              <Input
                label={t('erp.products.form.sale_price')}
                type="number"
                step="0.0001"
                min={0}
                required
                value={form.sale_price}
                onChange={(e) => set('sale_price', Number(e.target.value))}
              />
              <Select
                label={t('erp.products.form.tax')}
                value={form.tax_id ?? ''}
                onChange={(e) => set('tax_id', e.target.value || null)}
              >
                <option value="">—</option>
                {taxes.map((tx) => (
                  <option key={tx.id} value={tx.id}>
                    {tx.name} ({tx.rate}%)
                  </option>
                ))}
              </Select>
            </div>
          </FormSection>
        ) : null}

        {tab === 'inventory' ? (
          <FormSection title={t('erp.products.form.tabs.inventory')}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                label={t('erp.products.form.valuation_method')}
                required
                value={form.valuation_method}
                onChange={(e) => set('valuation_method', e.target.value as ValuationMethod)}
              >
                <option value="avco">{t('erp.products.form.valuation.avco')}</option>
                <option value="fifo">{t('erp.products.form.valuation.fifo')}</option>
                <option value="standard">{t('erp.products.form.valuation.standard')}</option>
              </Select>
              <Input
                label={t('erp.products.form.reorder_point')}
                type="number"
                step="0.0001"
                min={0}
                value={form.reorder_point ?? 0}
                onChange={(e) => set('reorder_point', Number(e.target.value))}
              />
              <Input
                label={t('erp.products.form.reorder_quantity')}
                type="number"
                step="0.0001"
                min={0}
                value={form.reorder_quantity ?? 0}
                onChange={(e) => set('reorder_quantity', Number(e.target.value))}
              />
            </div>
          </FormSection>
        ) : null}
      </form>
    </Modal>
  );
};
