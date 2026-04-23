import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Button, FormSection, Input, Modal, Select } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { warehouseApi } from '../../inventory/api';
import type { DeliverPayload, SalesOrder } from '../types';

interface Props {
  open: boolean;
  order: SalesOrder | null;
  onClose: () => void;
  onSubmit: (payload: DeliverPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const DeliverGoodsModal = ({ open, order, onClose, onSubmit, submitting }: Props) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data: warehouses = [] } = useQuery({ queryKey: ['warehouses'], queryFn: warehouseApi.list, enabled: open });

  const [warehouseId, setWarehouseId] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open || !order) return;
    setWarehouseId(warehouses[0]?.id ?? '');
    const initial: Record<string, number> = {};
    for (const l of order.lines ?? []) initial[l.id] = Math.max(0, l.ordered_qty - l.delivered_qty);
    setQuantities(initial);
  }, [open, order, warehouses]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!order || !warehouseId) return;
    const lines = Object.entries(quantities)
      .filter(([, q]) => q > 0)
      .map(([line_id, delivered_qty]) => ({ line_id, delivered_qty }));
    if (lines.length === 0) return;
    await onSubmit({ warehouse_id: warehouseId, lines });
  };

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={t('erp.so.deliver.title', { so: order?.order_number ?? '' })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="deliver-form" loading={submitting}>{t('erp.so.deliver.confirm')}</Button>
        </>
      }
    >
      <form id="deliver-form" onSubmit={submit} className="space-y-4">
        <FormSection title={t('erp.so.deliver.source')}>
          <Select required value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}
            label={t('erp.so.deliver.warehouse')}>
            <option value="">—</option>
            {warehouses.map((w) => (<option key={w.id} value={w.id}>{language === 'ar' ? w.name_ar || w.name : w.name}</option>))}
          </Select>
        </FormSection>
        <FormSection title={t('erp.so.deliver.lines')}>
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.po.form.product')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.so.deliver.ordered')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.so.deliver.already')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.so.deliver.deliver_now')}</th>
                </tr>
              </thead>
              <tbody>
                {order?.lines?.map((l) => {
                  const remaining = l.ordered_qty - l.delivered_qty;
                  return (
                    <tr key={l.id} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">
                        {l.product?.sku ?? '—'} · {language === 'ar' ? l.product?.name_ar || l.product?.name : l.product?.name}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">{l.ordered_qty.toFixed(2)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{l.delivered_qty.toFixed(2)}</td>
                      <td className="px-3 py-2">
                        <Input type="number" step="0.0001" min={0} max={remaining}
                          value={quantities[l.id] ?? 0}
                          onChange={(e) => setQuantities((q) => ({ ...q, [l.id]: Number(e.target.value) }))}
                          className="text-end" />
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
