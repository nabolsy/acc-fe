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
import { customerApi, quotationApi } from '../api';
import type { Quotation, StoreQuotationPayload } from '../types';

interface LineInput {
  product_id: string;
  quantity: number;
  unit_price: number;
  tax_id?: string | null;
  discount_percent?: number;
  description?: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

interface Props {
  open: boolean;
  onClose: () => void;
  initialId?: string | null;
  onSubmit: (payload: StoreQuotationPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const QuotationFormModal = ({ open, onClose, initialId, onSubmit, submitting }: Props) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const { data: customersPage } = useQuery({
    queryKey: ['customers-all'],
    queryFn: () => customerApi.list({ per_page: 100, status: 'true' }),
    enabled: open,
  });
  const { data: productsPage } = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ per_page: 200, status: 'true' }),
    enabled: open,
  });
  const { data: taxes = [] } = useQuery({ queryKey: ['taxes'], queryFn: taxApi.list, enabled: open });
  const existingQuery = useQuery({
    queryKey: ['quotation', initialId],
    queryFn: () => quotationApi.show(initialId!),
    enabled: open && !!initialId,
  });

  const [customerId, setCustomerId] = useState('');
  const [qDate, setQDate] = useState(todayIso());
  const [expiry, setExpiry] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<LineInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialId && existingQuery.data) {
      const q = existingQuery.data as Quotation;
      setCustomerId(q.customer_id);
      setQDate(q.quotation_date ?? todayIso());
      setExpiry(q.expiry_date ?? '');
      setNotes(q.notes ?? '');
      setLines((q.lines ?? []).map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        unit_price: l.unit_price,
        tax_id: l.tax_id,
        discount_percent: l.discount_percent,
        description: l.description ?? '',
      })));
    } else if (!initialId) {
      setCustomerId('');
      setQDate(todayIso());
      setExpiry('');
      setNotes('');
      setLines([{ product_id: '', quantity: 1, unit_price: 0 }]);
    }
  }, [open, initialId, existingQuery.data]);

  const customers = customersPage?.data ?? [];
  const products = productsPage?.data ?? [];

  const totals = useMemo(() => {
    let subtotal = 0, tax = 0;
    for (const l of lines) {
      if (!l.product_id || l.quantity <= 0) continue;
      const gross = l.quantity * l.unit_price;
      const afterDisc = gross * (1 - (l.discount_percent ?? 0) / 100);
      const taxRow = taxes.find((tx) => tx.id === l.tax_id);
      if (taxRow) {
        if (taxRow.type === 'inclusive') {
          const tv = (afterDisc * taxRow.rate) / (100 + taxRow.rate);
          subtotal += afterDisc - tv; tax += tv;
        } else {
          subtotal += afterDisc; tax += (afterDisc * taxRow.rate) / 100;
        }
      } else subtotal += afterDisc;
    }
    return { subtotal, tax, grand: subtotal + tax };
  }, [lines, taxes]);

  const addLine = () => setLines((p) => [...p, { product_id: '', quantity: 1, unit_price: 0 }]);
  const removeLine = (i: number) => setLines((p) => p.filter((_, idx) => idx !== i));
  const updateLine = (i: number, patch: Partial<LineInput>) =>
    setLines((p) => p.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const onProductChange = (idx: number, id: string) => {
    const p = products.find((x) => x.id === id);
    updateLine(idx, { product_id: id, unit_price: p?.sale_price ?? 0, tax_id: p?.tax_id ?? null });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!customerId) { setError(t('erp.quotation.form.customer_required')); return; }
    const clean = lines.filter((l) => l.product_id && l.quantity > 0);
    if (clean.length === 0) { setError(t('erp.quotation.form.lines_required')); return; }

    await onSubmit({
      customer_id: customerId,
      quotation_date: qDate,
      expiry_date: expiry || null,
      notes: notes || null,
      lines: clean.map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        unit_price: l.unit_price,
        tax_id: l.tax_id ?? null,
        discount_percent: l.discount_percent ?? 0,
        description: l.description || null,
      })),
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={initialId ? t('erp.quotation.edit') : t('erp.quotation.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="qt-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="qt-form" onSubmit={submit} className="space-y-5">
        <FormSection title={t('erp.quotation.form.header_section')}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label={t('erp.quotation.form.customer')} required value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">—</option>
              {customers.map((c) => (<option key={c.id} value={c.id}>{language === 'ar' ? c.name_ar || c.name : c.name}</option>))}
            </Select>
            <Input label={t('erp.quotation.form.date')} type="date" required value={qDate} onChange={(e) => setQDate(e.target.value)} />
            <Input label={t('erp.quotation.form.expiry')} type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
          </div>
        </FormSection>

        <FormSection title={t('erp.quotation.form.lines')}>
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
                      <Input type="number" step="0.0001" min={0} value={line.quantity}
                        onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })} className="text-end" />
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
            <div className="flex gap-6 tabular-nums"><span className="text-text-secondary">{t('erp.po.form.subtotal')}</span><span className="font-medium">{totals.subtotal.toFixed(2)}</span></div>
            <div className="flex gap-6 tabular-nums"><span className="text-text-secondary">{t('erp.po.form.tax_total')}</span><span className="font-medium">{totals.tax.toFixed(2)}</span></div>
            <div className="flex gap-6 tabular-nums text-base"><span className="font-semibold">{t('erp.po.form.grand_total')}</span><span className="font-semibold">{totals.grand.toFixed(2)}</span></div>
          </div>
        </FormSection>

        <FormSection title={t('erp.po.form.notes_section')}>
          <Textarea label={t('erp.po.form.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormSection>

        {error ? <p className="text-sm text-accent-danger">{error}</p> : null}
      </form>
    </Modal>
  );
};
