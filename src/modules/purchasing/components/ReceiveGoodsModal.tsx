import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Button, FormSection, Input, Modal, Select } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { warehouseApi } from '../../inventory/api';
import type { PurchaseOrder, ReceivePOPayload } from '../types';

interface ReceiveGoodsModalProps {
  open: boolean;
  onClose: () => void;
  order: PurchaseOrder | null;
  onSubmit: (payload: ReceivePOPayload) => Promise<unknown>;
  submitting?: boolean;
}

export const ReceiveGoodsModal = ({ open, onClose, order, onSubmit, submitting }: ReceiveGoodsModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: warehouseApi.list,
    enabled: open,
  });

  const [warehouseId, setWarehouseId] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open || !order) return;
    setWarehouseId(warehouses[0]?.id ?? '');
    const initial: Record<string, number> = {};
    for (const l of order.lines ?? []) {
      initial[l.id!] = Math.max(0, l.ordered_qty - l.received_qty);
    }
    setQuantities(initial);
  }, [open, order, warehouses]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!order || !warehouseId) return;
    const lines = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([line_id, received_qty]) => ({ line_id, received_qty }));
    if (lines.length === 0) return;
    await onSubmit({ warehouse_id: warehouseId, lines });
  };

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={t('erp.po.receive.title', { po: order?.po_number ?? '' })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="receive-form" loading={submitting}>
            {t('erp.po.receive.confirm')}
          </Button>
        </>
      }
    >
      <form id="receive-form" onSubmit={submit} className="space-y-4">
        <FormSection title={t('erp.po.receive.destination')}>
          <Select required value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} label={t('erp.po.receive.warehouse')}>
            <option value="">—</option>
            {warehouses.map((w) => (<option key={w.id} value={w.id}>{language === 'ar' ? w.name_ar || w.name : w.name}</option>))}
          </Select>
        </FormSection>

        <FormSection title={t('erp.po.receive.lines')}>
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.po.form.product')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.receive.ordered')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.receive.already_received')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.po.receive.receive_now')}</th>
                </tr>
              </thead>
              <tbody>
                {order?.lines?.map((l) => {
                  const remaining = l.ordered_qty - l.received_qty;
                  return (
                    <tr key={l.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <div className="font-medium">
                          {l.product?.sku ?? '—'} · {language === 'ar' ? l.product?.name_ar || l.product?.name : l.product?.name}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">{l.ordered_qty.toFixed(2)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{l.received_qty.toFixed(2)}</td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          step="0.0001"
                          min={0}
                          max={remaining}
                          value={quantities[l.id!] ?? 0}
                          onChange={(e) => setQuantities((q) => ({ ...q, [l.id!]: Number(e.target.value) }))}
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
