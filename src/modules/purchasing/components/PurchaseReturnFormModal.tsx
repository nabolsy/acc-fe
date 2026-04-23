import { useEffect, useState, type FormEvent } from 'react';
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
import { warehouseApi } from '../../inventory/api';
import { purchaseInvoiceApi, vendorApi } from '../api';
import type { PurchaseReturn, StoreReturnPayload } from '../types';

interface LineInput {
  product_id: string;
  quantity: number;
  unit_price: number;
  tax_id?: string | null;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

interface PurchaseReturnFormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: PurchaseReturn | null;
  onSubmit: (payload: StoreReturnPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const PurchaseReturnFormModal = ({
  open, onClose, initial, onSubmit, submitting,
}: PurchaseReturnFormModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const { data: vendors } = useQuery({
    queryKey: ['vendors-all'],
    queryFn: () => vendorApi.list({ per_page: 100, status: 'true' }),
    enabled: open,
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: warehouseApi.list,
    enabled: open,
  });
  const { data: products } = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ per_page: 100, status: 'true' }),
    enabled: open,
  });
  const { data: taxes = [] } = useQuery({
    queryKey: ['taxes'],
    queryFn: taxApi.list,
    enabled: open,
  });
  const { data: invoices } = useQuery({
    queryKey: ['purchase-invoices-list'],
    queryFn: () => purchaseInvoiceApi.list({ per_page: 100 }),
    enabled: open,
  });

  const [vendorId, setVendorId] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [returnDate, setReturnDate] = useState(todayIso());
  const [reason, setReason] = useState('');
  const [lines, setLines] = useState<LineInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setVendorId(initial.vendor_id);
      setInvoiceId(initial.purchase_invoice_id ?? '');
      setWarehouseId(initial.warehouse_id ?? '');
      setReturnDate(initial.return_date ?? todayIso());
      setReason(initial.reason ?? '');
      setLines((initial.lines ?? []).map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        unit_price: l.unit_price,
        tax_id: l.tax_id,
      })));
    } else {
      setVendorId('');
      setInvoiceId('');
      setWarehouseId(warehouses[0]?.id ?? '');
      setReturnDate(todayIso());
      setReason('');
      setLines([{ product_id: '', quantity: 1, unit_price: 0 }]);
    }
  }, [open, initial, warehouses]);

  const addLine = () => setLines((p) => [...p, { product_id: '', quantity: 1, unit_price: 0 }]);
  const removeLine = (i: number) => setLines((p) => p.filter((_, idx) => idx !== i));
  const updateLine = (i: number, patch: Partial<LineInput>) =>
    setLines((p) => p.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  const onProductChange = (idx: number, id: string) => {
    const p = products?.data.find((x) => x.id === id);
    updateLine(idx, { product_id: id, unit_price: p?.purchase_price ?? 0, tax_id: p?.tax_id ?? null });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!vendorId || !warehouseId) { setError(t('erp.return.form.vendor_warehouse_required')); return; }
    const clean = lines.filter((l) => l.product_id && l.quantity > 0);
    if (clean.length === 0) { setError(t('erp.return.form.lines_required')); return; }

    await onSubmit({
      vendor_id: vendorId,
      purchase_invoice_id: invoiceId || null,
      warehouse_id: warehouseId,
      return_date: returnDate,
      reason: reason || null,
      lines: clean.map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        unit_price: l.unit_price,
        tax_id: l.tax_id ?? null,
      })),
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={initial ? t('erp.return.edit') : t('erp.return.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="return-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="return-form" onSubmit={submit} className="space-y-5">
        <FormSection title={t('erp.return.form.header_section')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('erp.return.form.vendor')} required value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
              <option value="">—</option>
              {vendors?.data.map((v) => (<option key={v.id} value={v.id}>{language === 'ar' ? v.name_ar || v.name : v.name}</option>))}
            </Select>
            <Select label={t('erp.return.form.invoice')} value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
              <option value="">—</option>
              {invoices?.data.map((i) => (<option key={i.id} value={i.id}>{i.invoice_number}</option>))}
            </Select>
            <Select label={t('erp.return.form.warehouse')} required value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
              <option value="">—</option>
              {warehouses.map((w) => (<option key={w.id} value={w.id}>{language === 'ar' ? w.name_ar || w.name : w.name}</option>))}
            </Select>
            <Input label={t('erp.return.form.date')} type="date" required value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
            <Textarea className="sm:col-span-2" label={t('erp.return.form.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </FormSection>

        <FormSection title={t('erp.return.form.lines')}>
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.po.form.product')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.form.quantity')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.form.unit_price')}</th>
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
                        {products?.data.map((p) => (<option key={p.id} value={p.id}>{p.sku} · {language === 'ar' ? p.name_ar || p.name : p.name}</option>))}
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
        </FormSection>

        {error ? <p className="text-sm text-accent-danger">{error}</p> : null}
      </form>
    </Modal>
  );
};
