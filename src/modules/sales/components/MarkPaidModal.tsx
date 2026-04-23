import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Input, Modal } from '../../../components/ui';
import type { SalesInvoice } from '../types';

interface Props {
  open: boolean;
  invoice: SalesInvoice | null;
  onClose: () => void;
  onSubmit: (amount?: number) => Promise<unknown>;
  submitting?: boolean;
}

export const MarkPaidModal = ({ open, invoice, onClose, onSubmit, submitting }: Props) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'full' | 'partial'>('full');
  const [amount, setAmount] = useState(0);

  useEffect(() => {
    if (!open || !invoice) return;
    setMode('full');
    setAmount(invoice.amount_due);
  }, [open, invoice]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    await onSubmit(mode === 'full' ? undefined : amount);
  };

  return (
    <Modal open={open} onClose={onClose} size="sm"
      title={t('erp.si.mark_paid.title', { invoice: invoice?.invoice_number ?? '' })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="paid-form" loading={submitting}>{t('erp.si.mark_paid.confirm')}</Button>
        </>
      }
    >
      <form id="paid-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-2 rounded-lg bg-bg-secondary p-1 text-sm">
          <button type="button" onClick={() => setMode('full')}
            className={`flex-1 rounded-md px-3 py-1.5 ${mode === 'full' ? 'bg-bg-card shadow-sm' : 'text-text-secondary'}`}>
            {t('erp.si.mark_paid.full')}
          </button>
          <button type="button" onClick={() => setMode('partial')}
            className={`flex-1 rounded-md px-3 py-1.5 ${mode === 'partial' ? 'bg-bg-card shadow-sm' : 'text-text-secondary'}`}>
            {t('erp.si.mark_paid.partial')}
          </button>
        </div>

        {mode === 'full' ? (
          <div className="rounded-lg border border-border bg-bg-secondary p-3 text-sm">
            <div className="text-text-secondary">{t('erp.si.mark_paid.due_amount')}</div>
            <div className="text-lg font-semibold tabular-nums">{invoice?.amount_due.toFixed(2) ?? '0.00'}</div>
          </div>
        ) : (
          <Input label={t('erp.si.mark_paid.amount')} type="number" step="0.01" min={0.01}
            max={invoice?.amount_due ?? 0} required
            value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        )}
      </form>
    </Modal>
  );
};
