import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';

import { Badge, Button, Input, Modal, Select, Textarea } from '../../../components/ui';
import { apiClient } from '../../../api/client';
import type { Note, PartyType } from '../types';

interface Product { id: string; name: string; name_ar: string; sku: string; tax_id: string | null; }
interface Tax { id: string; name: string; rate: number; type: 'inclusive' | 'exclusive'; }

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const calcLine = (qty: number, price: number, tax?: Tax) => {
  const gross = qty * price;
  if (!tax) return { tax_amount: 0, line_total: gross };
  const rate = Number(tax.rate) / 100;
  if (tax.type === 'inclusive') {
    const net = gross / (1 + rate);
    return { tax_amount: +(gross - net).toFixed(4), line_total: +gross.toFixed(4) };
  }
  const t = +(gross * rate).toFixed(4);
  return { tax_amount: t, line_total: +(gross + t).toFixed(4) };
};

/**
 * Shared form for both DebitNote and CreditNote. Only copy/labels differ.
 */
export const NoteFormModal = ({
  kind, open, initial, onClose, onSubmit, submitting,
}: {
  kind: 'debit' | 'credit';
  open: boolean;
  initial?: Note | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
  submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<{
    party_type: PartyType;
    vendor_id: string | null;
    customer_id: string | null;
    date: string;
    reason: string | null;
    reason_ar: string | null;
    lines: Array<{ product_id: string | null; description: string | null; quantity: number; unit_price: number; tax_id: string | null }>;
  }>({
    party_type: 'vendor', vendor_id: null, customer_id: null,
    date: new Date().toISOString().slice(0, 10), reason: '', reason_ar: '',
    lines: [{ product_id: null, description: null, quantity: 1, unit_price: 0, tax_id: null }],
  });

  useEffect(() => {
    if (!open) return;
    setForm(initial ? {
      party_type: initial.party_type,
      vendor_id: initial.vendor_id, customer_id: initial.customer_id,
      date: initial.date?.slice(0, 10),
      reason: initial.reason, reason_ar: initial.reason_ar,
      lines: initial.lines?.length
        ? initial.lines.map((l) => ({ product_id: l.product_id, description: l.description,
            quantity: Number(l.quantity), unit_price: Number(l.unit_price), tax_id: l.tax_id }))
        : [{ product_id: null, description: null, quantity: 1, unit_price: 0, tax_id: null }],
    } : {
      party_type: 'vendor', vendor_id: null, customer_id: null,
      date: new Date().toISOString().slice(0, 10), reason: '', reason_ar: '',
      lines: [{ product_id: null, description: null, quantity: 1, unit_price: 0, tax_id: null }],
    });
  }, [open, initial]);

  const products = useQuery({
    queryKey: ['products-for-note'],
    queryFn: async () => (await apiClient.get<{ data: Product[] }>('/products', {
      tokenKind: 'company', params: { per_page: 200, active: 'true' },
    })).data.data,
    enabled: open,
  });

  const taxes = useQuery({
    queryKey: ['taxes-for-note'],
    queryFn: async () => (await apiClient.get<{ data: Tax[] }>('/taxes', { tokenKind: 'company' })).data.data,
    enabled: open,
  });

  const parties = useQuery({
    queryKey: ['note-parties', form.party_type],
    queryFn: async () => {
      const url = form.party_type === 'vendor' ? '/vendors' : '/customers';
      return (await apiClient.get<{ data: Array<{ id: string; name: string; name_ar: string }> }>(url, {
        tokenKind: 'company', params: { per_page: 200, active: 'true' },
      })).data.data;
    },
    enabled: open,
  });

  const totals = useMemo(() => {
    const taxMap = Object.fromEntries((taxes.data ?? []).map((t) => [t.id, t]));
    let subtotal = 0, tax_total = 0, grand_total = 0;
    form.lines.forEach((l) => {
      if (!l.quantity || !l.unit_price) return;
      const tax = l.tax_id ? taxMap[l.tax_id] : undefined;
      const { tax_amount, line_total } = calcLine(Number(l.quantity), Number(l.unit_price), tax);
      const net = tax?.type === 'inclusive' ? line_total - tax_amount : line_total - tax_amount;
      subtotal += net;
      tax_total += tax_amount;
      grand_total += line_total;
    });
    return { subtotal: +subtotal.toFixed(2), tax_total: +tax_total.toFixed(2), grand_total: +grand_total.toFixed(2) };
  }, [form.lines, taxes.data]);

  const setLine = (i: number, patch: Partial<typeof form.lines[number]>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l, idx) => idx === i ? { ...l, ...patch } : l) }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      vendor_id: form.party_type === 'vendor' ? form.vendor_id : null,
      customer_id: form.party_type === 'customer' ? form.customer_id : null,
      lines: form.lines.filter((l) => l.quantity > 0 && l.unit_price >= 0),
    });
  };

  const isDebit = kind === 'debit';
  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={initial ? (isDebit ? t('erp.dn.edit') : t('erp.cn.edit')) : (isDebit ? t('erp.dn.add') : t('erp.cn.add'))}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="note-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="note-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label={t('erp.note.form.party_type')} value={form.party_type}
            onChange={(e) => setForm({ ...form, party_type: e.target.value as PartyType })}>
            <option value="vendor">{t('erp.note.party.vendor')}</option>
            <option value="customer">{t('erp.note.party.customer')}</option>
          </Select>
          <Select label={form.party_type === 'vendor' ? t('erp.note.form.vendor') : t('erp.note.form.customer')}
            required
            value={(form.party_type === 'vendor' ? form.vendor_id : form.customer_id) ?? ''}
            onChange={(e) => setForm({
              ...form,
              [form.party_type === 'vendor' ? 'vendor_id' : 'customer_id']: e.target.value || null,
            })}>
            <option value="">—</option>
            {(parties.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Input label={t('erp.note.form.date')} type="date" value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </div>

        <Textarea label={t('erp.note.form.reason')} value={form.reason ?? ''}
          onChange={(e) => setForm({ ...form, reason: e.target.value })} />

        <div className="rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-bg-muted/30 text-xs text-text-secondary">
              <tr>
                <th className="px-2 py-2 text-start">{t('erp.po.form.product')}</th>
                <th className="px-2 py-2 text-end">{t('erp.po.form.quantity')}</th>
                <th className="px-2 py-2 text-end">{t('erp.po.form.unit_price')}</th>
                <th className="px-2 py-2 text-start">{t('erp.po.form.tax')}</th>
                <th className="px-2 py-2 text-end">{t('erp.po.form.subtotal')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {form.lines.map((l, i) => {
                const tax = (taxes.data ?? []).find((x) => x.id === l.tax_id);
                const { line_total } = calcLine(Number(l.quantity || 0), Number(l.unit_price || 0), tax);
                return (
                  <tr key={i} className="border-t border-border">
                    <td className="px-2 py-1">
                      <Select value={l.product_id ?? ''}
                        onChange={(e) => {
                          const p = (products.data ?? []).find((x) => x.id === e.target.value);
                          setLine(i, { product_id: e.target.value || null, tax_id: p?.tax_id ?? null });
                        }}>
                        <option value="">—</option>
                        {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
                      </Select>
                    </td>
                    <td className="px-2 py-1"><Input type="number" step="0.01" min={0} value={l.quantity}
                      onChange={(e) => setLine(i, { quantity: Number(e.target.value) })} /></td>
                    <td className="px-2 py-1"><Input type="number" step="0.01" min={0} value={l.unit_price}
                      onChange={(e) => setLine(i, { unit_price: Number(e.target.value) })} /></td>
                    <td className="px-2 py-1">
                      <Select value={l.tax_id ?? ''} onChange={(e) => setLine(i, { tax_id: e.target.value || null })}>
                        <option value="">—</option>
                        {(taxes.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </Select>
                    </td>
                    <td className="px-2 py-1 text-end">{fmt(line_total)}</td>
                    <td className="px-2 py-1">
                      {form.lines.length > 1 ? (
                        <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} type="button"
                          onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }))} />
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between">
          <Button variant="outline" type="button" icon={<Plus className="h-4 w-4" />}
            onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, { product_id: null, description: null, quantity: 1, unit_price: 0, tax_id: null }] }))}>
            {t('erp.po.form.add_line')}
          </Button>
          <div className="flex gap-4 text-sm">
            <Badge tone="neutral">{t('erp.po.form.subtotal')}: {fmt(totals.subtotal)}</Badge>
            <Badge tone="neutral">{t('erp.po.form.tax_total')}: {fmt(totals.tax_total)}</Badge>
            <Badge tone="info">{t('erp.po.form.grand_total')}: {fmt(totals.grand_total)}</Badge>
          </div>
        </div>
      </form>
    </Modal>
  );
};
