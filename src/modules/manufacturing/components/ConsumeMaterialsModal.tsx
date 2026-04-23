import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, FormSection, Input, Modal } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import type { ConsumeMaterialsPayload, ProductionOrder } from '../types';

interface ConsumeMaterialsModalProps {
  open: boolean;
  order: ProductionOrder | null;
  onClose: () => void;
  onSubmit: (payload: ConsumeMaterialsPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const ConsumeMaterialsModal = ({ open, order, onClose, onSubmit, submitting }: ConsumeMaterialsModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open || !order) return;
    const initial: Record<string, number> = {};
    for (const l of order.lines ?? []) {
      initial[l.id] = Math.max(0, l.required_qty - l.consumed_qty);
    }
    setQuantities(initial);
  }, [open, order]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!order) return;
    const lines = Object.entries(quantities)
      .filter(([, q]) => q > 0)
      .map(([line_id, consumed_qty]) => ({ line_id, consumed_qty }));
    if (lines.length === 0) return;
    await onSubmit({ lines });
  };

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={t('erp.production.consume.title', { mo: order?.order_number ?? '' })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="consume-form" loading={submitting}>
            {t('erp.production.consume.confirm')}
          </Button>
        </>
      }
    >
      <form id="consume-form" onSubmit={submit}>
        <FormSection title={t('erp.production.consume.materials')}>
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.production.consume.product')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.production.consume.required')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.production.consume.already')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.production.consume.now')}</th>
                </tr>
              </thead>
              <tbody>
                {order?.lines?.map((l) => {
                  const remaining = l.required_qty - l.consumed_qty;
                  return (
                    <tr key={l.id} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">
                        {l.product?.sku ?? '—'} · {language === 'ar' ? l.product?.name_ar || l.product?.name : l.product?.name}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">{l.required_qty.toFixed(2)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{l.consumed_qty.toFixed(2)}</td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          step="0.0001"
                          min={0}
                          max={remaining}
                          value={quantities[l.id] ?? 0}
                          onChange={(e) => setQuantities((q) => ({ ...q, [l.id]: Number(e.target.value) }))}
                          className="text-end"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </FormSection>
      </form>
    </Modal>
  );
};
