import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  Badge, Button, Input, Modal, Select, useToast,
} from '../../../components/ui';
import { apiClient } from '../../../api/client';
import { bankAccountApi, customerPaymentApi, vendorPaymentApi } from '../api';

interface Party { id: string; name: string; name_ar: string; }
interface OpenInvoice {
  id: string;
  invoice_number: string;
  grand_total: number;
  amount_paid: number;
  due: number;
  allocate?: number;
}

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Shared payment form used by both vendor payments (`kind='vendor'`,
 * allocation key `purchase_invoice_id`) and customer payments.
 */
export const PaymentFormModal = ({
  kind, open, onClose, onSaved,
}: {
  kind: 'vendor' | 'customer';
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [partyId, setPartyId] = useState('');
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<'bank_transfer' | 'check' | 'cash'>('bank_transfer');
  const [bankId, setBankId] = useState('');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoices, setInvoices] = useState<OpenInvoice[]>([]);

  useEffect(() => {
    if (!open) return;
    setPartyId(''); setAmount(0); setMethod('bank_transfer');
    setBankId(''); setReference(''); setDate(new Date().toISOString().slice(0, 10));
    setInvoices([]);
  }, [open]);

  const banks = useQuery({ queryKey: ['bank-accounts'], queryFn: () => bankAccountApi.list(), enabled: open });
  const parties = useQuery({
    queryKey: ['payment-parties', kind],
    queryFn: async () => {
      if (kind === 'vendor') {
        const { data } = await apiClient.get<{ data: Party[] }>('/vendors', { tokenKind: 'company' });
        return data.data;
      }
      const { data } = await apiClient.get<{ data: Party[] }>('/customers', { tokenKind: 'company' });
      return data.data;
    },
    enabled: open,
  });

  // Fetch open invoices when party changes.
  useEffect(() => {
    if (!partyId) { setInvoices([]); return; }
    const run = async () => {
      const url = kind === 'vendor' ? '/purchase-invoices' : '/sales-invoices';
      const param = kind === 'vendor' ? 'vendor_id' : 'customer_id';
      const { data } = await apiClient.get<{
        data: Array<{ id: string; invoice_number: string; grand_total: number; amount_paid: number; status: string }>
      }>(url, { tokenKind: 'company', params: { [param]: partyId, per_page: 100 } });
      const open = data.data
        .filter((i) => i.status !== 'cancelled')
        .map((i) => ({
          id: i.id, invoice_number: i.invoice_number,
          grand_total: Number(i.grand_total), amount_paid: Number(i.amount_paid),
          due: Math.max(0, Number(i.grand_total) - Number(i.amount_paid)),
          allocate: 0,
        }))
        .filter((i) => i.due > 0.01);
      setInvoices(open);
    };
    run().catch(() => setInvoices([]));
  }, [partyId, kind]);

  const allocatedTotal = useMemo(
    () => invoices.reduce((s, i) => s + Number(i.allocate ?? 0), 0),
    [invoices],
  );

  const remaining = Number(amount) - allocatedTotal;

  const create = useMutation({
    mutationFn: async () => {
      const allocKey = kind === 'vendor' ? 'purchase_invoice_id' : 'sales_invoice_id';
      const payload = {
        [kind === 'vendor' ? 'vendor_id' : 'customer_id']: partyId,
        amount,
        payment_date: date,
        payment_method: method,
        bank_account_id: bankId || null,
        reference: reference || null,
        allocations: invoices
          .filter((i) => Number(i.allocate ?? 0) > 0)
          .map((i) => ({ [allocKey]: i.id, amount: i.allocate })),
      };
      return kind === 'vendor'
        ? vendorPaymentApi.create(payload as unknown as Record<string, unknown>)
        : customerPaymentApi.create(payload as unknown as Record<string, unknown>);
    },
    onSuccess: () => onSaved(),
    onError: (e: unknown) => {
      const r = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { errors?: Record<string,string[]>; message?: string } } }).response?.data : null;
      toast.error(r?.message ?? Object.values(r?.errors ?? {}).flat().join(' ') ?? t('common.save_failed', { defaultValue: 'Failed' }));
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!partyId || !amount || amount <= 0) return;
    if (allocatedTotal > amount + 0.0001) {
      toast.error(t('erp.payment.allocations_exceed'));
      return;
    }
    create.mutate();
  };

  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={kind === 'vendor' ? t('erp.vp.add') : t('erp.cp.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="pay-form" loading={create.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="pay-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label={kind === 'vendor' ? t('erp.vp.form.vendor') : t('erp.cp.form.customer')} required
            value={partyId} onChange={(e) => setPartyId(e.target.value)}>
            <option value="">—</option>
            {(parties.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Input label={t('erp.payment.amount')} type="number" step="0.01" min={0} required
            value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          <Select label={t('erp.payment.method')} value={method}
            onChange={(e) => setMethod(e.target.value as typeof method)}>
            <option value="bank_transfer">{t('erp.payment.method.bank_transfer')}</option>
            <option value="check">{t('erp.payment.method.check')}</option>
            <option value="cash">{t('erp.payment.method.cash')}</option>
          </Select>
          <Select label={t('erp.payment.bank')} value={bankId} onChange={(e) => setBankId(e.target.value)}>
            <option value="">—</option>
            {(banks.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.bank_name} ({fmt(Number(b.current_balance))})</option>)}
          </Select>
          <Input label={t('erp.payment.date')} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label={t('erp.payment.reference')} value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>

        <div className="rounded-md border border-border">
          <div className="border-b border-border bg-bg-muted/30 px-3 py-2 text-sm font-medium">
            {t('erp.payment.open_invoices')}
          </div>
          {invoices.length === 0 ? (
            <div className="px-3 py-4 text-sm text-text-secondary">{t('erp.payment.no_open')}</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-bg-muted/20 text-xs text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.payment.invoice')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.payment.total')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.payment.paid')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.payment.due')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.payment.allocate')}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i, idx) => (
                  <tr key={i.id} className="border-t border-border">
                    <td className="px-3 py-2 font-mono text-xs">{i.invoice_number}</td>
                    <td className="px-3 py-2 text-end">{fmt(i.grand_total)}</td>
                    <td className="px-3 py-2 text-end">{fmt(i.amount_paid)}</td>
                    <td className="px-3 py-2 text-end font-medium">{fmt(i.due)}</td>
                    <td className="px-3 py-2 text-end">
                      <Input type="number" step="0.01" min={0} max={i.due}
                        value={i.allocate ?? 0}
                        onChange={(e) => setInvoices((list) => list.map((r, j) => j === idx
                          ? { ...r, allocate: Math.min(Number(e.target.value), r.due) } : r))} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border bg-bg-muted/30 text-sm">
                  <td colSpan={4} className="px-3 py-2 text-end font-medium">
                    {t('erp.payment.allocated')} — {t('erp.payment.unallocated')}
                  </td>
                  <td className="px-3 py-2 text-end">
                    <div className="flex flex-col items-end gap-1">
                      <span>{fmt(allocatedTotal)}</span>
                      <Badge tone={Math.abs(remaining) < 0.0001 ? 'success' : remaining > 0 ? 'warning' : 'danger'}>
                        {fmt(remaining)}
                      </Badge>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </form>
    </Modal>
  );
};
