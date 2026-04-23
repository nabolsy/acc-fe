import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';

import { Button, FormSection, Input, Modal, Select } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { productApi, unitApi } from '../../product/api';
import { bomApi } from '../api';
import type { Bom, StoreBomPayload } from '../types';

interface LineInput {
  product_id: string;
  quantity: number;
  unit_of_measure_id?: string | null;
}

interface BomFormModalProps {
  open: boolean;
  initialId?: string | null;
  onClose: () => void;
  onSubmit: (payload: StoreBomPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const BomFormModal = ({ open, initialId, onClose, onSubmit, submitting }: BomFormModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const productsQuery = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ per_page: 200, status: 'true' }),
    enabled: open,
  });
  const { data: units = [] } = useQuery({ queryKey: ['units'], queryFn: unitApi.list, enabled: open });
  const existing = useQuery({
    queryKey: ['bom', initialId],
    queryFn: () => bomApi.show(initialId!),
    enabled: open && !!initialId,
  });

  const [productId, setProductId] = useState('');
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [lines, setLines] = useState<LineInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialId && existing.data) {
      const b = existing.data as Bom;
      setProductId(b.product_id);
      setName(b.name);
      setNameAr(b.name_ar);
      setQuantity(b.quantity);
      setLines((b.lines ?? []).map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        unit_of_measure_id: l.unit_of_measure_id ?? null,
      })));
    } else if (!initialId) {
      setProductId('');
      setName('');
      setNameAr('');
      setQuantity(1);
      setLines([{ product_id: '', quantity: 1 }]);
    }
  }, [open, initialId, existing.data]);

  const products = productsQuery.data?.data ?? [];

  const addLine = () => setLines((p) => [...p, { product_id: '', quantity: 1 }]);
  const removeLine = (idx: number) => setLines((p) => p.filter((_, i) => i !== idx));
  const updateLine = (idx: number, patch: Partial<LineInput>) =>
    setLines((p) => p.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  const onProductChange = (idx: number, id: string) => {
    const p = products.find((x) => x.id === id);
    updateLine(idx, { product_id: id, unit_of_measure_id: p?.unit_of_measure_id ?? null });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!productId) { setError(t('erp.bom.form.product_required')); return; }
    const clean = lines.filter((l) => l.product_id && l.quantity > 0);
    if (clean.length === 0) { setError(t('erp.bom.form.lines_required')); return; }
    if (clean.some((l) => l.product_id === productId)) { setError(t('erp.bom.form.self_reference')); return; }

    await onSubmit({
      product_id: productId,
      name,
      name_ar: nameAr,
      quantity,
      lines: clean.map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        unit_of_measure_id: l.unit_of_measure_id ?? null,
      })),
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={initialId ? t('erp.bom.edit') : t('erp.bom.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="bom-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="bom-form" onSubmit={submit} className="space-y-5">
        <FormSection title={t('erp.bom.form.header_section')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('erp.bom.form.product')} required value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">—</option>
              {products.map((p) => (<option key={p.id} value={p.id}>{p.sku} · {language === 'ar' ? p.name_ar || p.name : p.name}</option>))}
            </Select>
            <Input label={t('erp.bom.form.quantity')} type="number" step="0.0001" min={0.0001} required
              value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            <Input label={t('erp.bom.form.name')} required value={name} onChange={(e) => setName(e.target.value)} />
            <Input label={t('erp.bom.form.name_ar')} required value={nameAr} onChange={(e) => setNameAr(e.target.value)} dir="rtl" />
          </div>
        </FormSection>

        <FormSection title={t('erp.bom.form.components')}>
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.bom.form.component')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.bom.form.component_qty')}</th>
                  <th className="px-3 py-2 text-start">{t('erp.bom.form.unit')}</th>
                  <th className="w-0 px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="border-t border-border">
                    <td className="px-3 py-2">
                      <Select value={line.product_id} onChange={(e) => onProductChange(idx, e.target.value)}>
                        <option value="">—</option>
                        {products.map((p) => (<option key={p.id} value={p.id}>{p.sku} · {language === 'ar' ? p.name_ar || p.name : p.name}</option>))}
                      </Select>
                    </td>
                    <td className="px-3 py-2">
                      <Input type="number" step="0.0001" min={0} value={line.quantity}
                        onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })} className="text-end" />
                    </td>
                    <td className="px-3 py-2">
                      <Select value={line.unit_of_measure_id ?? ''} onChange={(e) => updateLine(idx, { unit_of_measure_id: e.target.value || null })}>
                        <option value="">—</option>
                        {units.map((u) => (<option key={u.id} value={u.id}>{u.abbreviation}</option>))}
                      </Select>
                    </td>
                    <td className="px-3 py-2">
                      <Button type="button" variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => removeLine(idx)} disabled={lines.length === 1} aria-label={t('common.delete')} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-border px-3 py-2">
              <Button type="button" variant="outline" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={addLine}>
                {t('erp.bom.form.add_component')}
              </Button>
            </div>
          </div>
        </FormSection>

        {error ? <p className="text-sm text-accent-danger">{error}</p> : null}
      </form>
    </Modal>
  );
};
