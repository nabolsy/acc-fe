import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';

import {
  Button,
  FormSection,
  Input,
  Modal,
  Select,
  Textarea,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { productApi, taxApi } from '../../product/api';
import { purchaseOrderApi, vendorApi } from '../api';
import type { PurchaseOrder, StorePOPayload } from '../types';

interface LineInput {
  product_id: string;
  ordered_qty: number;
  unit_price: number;
  tax_id?: string | null;
  discount_percent?: number;
  description?: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

interface PurchaseOrderFormModalProps {
  open: boolean;
  onClose: () => void;
  initialId?: string | null;
  onSubmit: (payload: StorePOPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const PurchaseOrderFormModal = ({
  open, onClose, initialId, onSubmit, submitting,
}: PurchaseOrderFormModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const vendorsQuery = useQuery({
    queryKey: ['vendors-all'],
    queryFn: () => vendorApi.list({ per_page: 100, status: 'true' }),
    enabled: open,
  });
  const productsQuery = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ per_page: 100, status: 'true' }),
    enabled: open,
  });
  const { data: taxes = [] } = useQuery({
    queryKey: ['taxes'],
    queryFn: taxApi.list,
    enabled: open,
  });
  const existingQuery = useQuery({
    queryKey: ['purchase-order', initialId],
    queryFn: () => purchaseOrderApi.show(initialId!),
    enabled: open && !!initialId,
  });

  const [vendorId, setVendorId] = useState('');
  const [orderDate, setOrderDate] = useState(todayIso());
  const [expected, setExpected] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [notesAr, setNotesAr] = useState('');
  const [lines, setLines] = useState<LineInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialId && existingQuery.data) {
      const po = existingQuery.data as PurchaseOrder;
      setVendorId(po.vendor_id);
      setOrderDate(po.order_date ?? todayIso());
      setExpected(po.expected_delivery_date ?? '');
      setNotes(po.notes ?? '');
      setNotesAr(po.notes_ar ?? '');
      setLines((po.lines ?? []).map((l) => ({
        product_id: l.product_id,
        ordered_qty: l.ordered_qty,
        unit_price: l.unit_price,
        tax_id: l.tax_id ?? null,
        discount_percent: l.discount_percent,
        description: l.description ?? '',
      })));
    } else if (!initialId) {
      setVendorId('');
      setOrderDate(todayIso());
      setExpected('');
      setNotes('');
      setNotesAr('');
      setLines([{ product_id: '', ordered_qty: 1, unit_price: 0 }]);
    }
  }, [open, initialId, existingQuery.data]);

  const products = productsQuery.data?.data ?? [];
  const vendors = vendorsQuery.data?.data ?? [];

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const l of lines) {
      if (!l.product_id || l.ordered_qty <= 0) continue;
      const gross = l.ordered_qty * l.unit_price;
      const afterDisc = gross * (1 - (l.discount_percent ?? 0) / 100);
      const taxRow = taxes.find((tx) => tx.id === l.tax_id);
      if (taxRow) {
        if (taxRow.type === 'inclusive') {
          const t = (afterDisc * taxRow.rate) / (100 + taxRow.rate);
          subtotal += afterDisc - t;
          tax += t;
        } else {
          subtotal += afterDisc;
          tax += (afterDisc * taxRow.rate) / 100;
        }
      } else {
        subtotal += afterDisc;
      }
    }
    return { subtotal, tax, grand: subtotal + tax };
  }, [lines, taxes]);

  const addLine = () => setLines((p) => [...p, { product_id: '', ordered_qty: 1, unit_price: 0 }]);
  const removeLine = (idx: number) => setLines((p) => p.filter((_, i) => i !== idx));
  const updateLine = (idx: number, patch: Partial<LineInput>) =>
    setLines((p) => p.map((l, i) => (i === idx ? { ...l, ...patch } : l)));

  const onProductChange = (idx: number, id: string) => {
    const p = products.find((x) => x.id === id);
    updateLine(idx, {
      product_id: id,
      unit_price: p?.purchase_price ?? 0,
      tax_id: p?.tax_id ?? null,
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!vendorId) { setError(t('erp.po.form.vendor_required')); return; }
    const clean = lines.filter((l) => l.product_id && l.ordered_qty > 0);
    if (clean.length === 0) { setError(t('erp.po.form.lines_required')); return; }

    await onSubmit({
      vendor_id: vendorId,
      order_date: orderDate,
      expected_delivery_date: expected || null,
      notes: notes || null,
      notes_ar: notesAr || null,
      lines: clean.map((l) => ({
        product_id: l.product_id,
        ordered_qty: l.ordered_qty,
        unit_price: l.unit_price,
        tax_id: l.tax_id ?? null,
        discount_percent: l.discount_percent ?? 0,
        description: l.description || null,
      })),
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={initialId ? t('erp.po.edit') : t('erp.po.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="po-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="po-form" onSubmit={submit} className="space-y-5">
        <FormSection title={t('erp.po.form.header_section')}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label={t('erp.po.form.vendor')} required value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
              <option value="">—</option>
              {vendors.map((v) => (<option key={v.id} value={v.id}>{language === 'ar' ? v.name_ar || v.name : v.name}</option>))}
            </Select>
            <Input label={t('erp.po.form.order_date')} type="date" required value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            <Input label={t('erp.po.form.expected_delivery')} type="date" value={expected} onChange={(e) => setExpected(e.target.value)} />
          </div>
        </FormSection>

        <FormSection title={t('erp.po.form.lines')}>
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.po.form.product')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.form.quantity')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.form.unit_price')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.form.discount')}</th>
                  <th className="px-3 py-2 text-start">{t('erp.po.form.tax')}</th>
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
                      <Input type="number" step="0.0001" min={0} value={line.ordered_qty}
                        onChange={(e) => updateLine(idx, { ordered_qty: Number(e.target.value) })} className="text-end" />
                    </td>
                    <td className="px-3 py-2">
                      <Input type="number" step="0.0001" min={0} value={line.unit_price}
                        onChange={(e) => updateLine(idx, { unit_price: Number(e.target.value) })} className="text-end" />
                    </td>
                    <td className="px-3 py-2">
                      <Input type="number" step="0.01" min={0} max={100} value={line.discount_percent ?? 0}
                        onChange={(e) => updateLine(idx, { discount_percent: Number(e.target.value) })} className="text-end" />
                    </td>
                    <td className="px-3 py-2">
                      <Select value={line.tax_id ?? ''} onChange={(e) => updateLine(idx, { tax_id: e.target.value || null })}>
                        <option value="">—</option>
                        {taxes.map((tx) => (<option key={tx.id} value={tx.id}>{tx.name} ({tx.rate}%)</option>))}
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
                {t('erp.po.form.add_line')}
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 pt-2 text-sm">
            <div className="flex gap-6 tabular-nums">
              <span className="text-text-secondary">{t('erp.po.form.subtotal')}</span>
              <span className="font-medium">{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex gap-6 tabular-nums">
              <span className="text-text-secondary">{t('erp.po.form.tax_total')}</span>
              <span className="font-medium">{totals.tax.toFixed(2)}</span>
            </div>
            <div className="flex gap-6 tabular-nums text-base">
              <span className="font-semibold">{t('erp.po.form.grand_total')}</span>
              <span className="font-semibold">{totals.grand.toFixed(2)}</span>
            </div>
          </div>
        </FormSection>

        <FormSection title={t('erp.po.form.notes_section')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Textarea label={t('erp.po.form.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Textarea label={t('erp.po.form.notes_ar')} value={notesAr} onChange={(e) => setNotesAr(e.target.value)} dir="rtl" />
          </div>
        </FormSection>

        {error ? <p className="text-sm text-accent-danger">{error}</p> : null}
      </form>
    </Modal>
  );
};
