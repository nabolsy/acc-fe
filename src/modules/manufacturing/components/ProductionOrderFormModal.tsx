import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';

import { Button, FormSection, Input, Modal, Select } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { productApi } from '../../product/api';
import { warehouseApi } from '../../inventory/api';
import { bomApi, workCenterApi } from '../api';
import type { StoreProductionOrderPayload } from '../types';

interface RoutingInput {
  work_center_id: string;
  operation_name: string;
  planned_duration_hours: number;
}

interface ProductionOrderFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreProductionOrderPayload) => Promise<unknown>;
  submitting?: boolean;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const ProductionOrderFormModal = ({ open, onClose, onSubmit, submitting }: ProductionOrderFormModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const { data: productsPage } = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ per_page: 200, status: 'true' }),
    enabled: open,
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: warehouseApi.list,
    enabled: open,
  });
  const { data: workCenters = [] } = useQuery({
    queryKey: ['work-centers'],
    queryFn: workCenterApi.list,
    enabled: open,
  });
  const { data: bomsPage } = useQuery({
    queryKey: ['boms-all'],
    queryFn: () => bomApi.list({ per_page: 200, status: 'true' }),
    enabled: open,
  });

  const [productId, setProductId] = useState('');
  const [bomId, setBomId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sourceWh, setSourceWh] = useState('');
  const [destWh, setDestWh] = useState('');
  const [plannedStart, setPlannedStart] = useState(todayIso());
  const [plannedEnd, setPlannedEnd] = useState('');
  const [routing, setRouting] = useState<RoutingInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setProductId('');
    setBomId('');
    setQuantity(1);
    setSourceWh(warehouses[0]?.id ?? '');
    setDestWh(warehouses[0]?.id ?? '');
    setPlannedStart(todayIso());
    setPlannedEnd('');
    setRouting([]);
    setError(null);
  }, [open, warehouses]);

  const products = productsPage?.data ?? [];
  const boms = bomsPage?.data ?? [];
  // Auto-filter BoMs to those for the selected product.
  const bomsForProduct = useMemo(
    () => boms.filter((b) => !productId || b.product_id === productId),
    [boms, productId],
  );

  const addStep = () => setRouting((p) => [...p, { work_center_id: '', operation_name: '', planned_duration_hours: 1 }]);
  const removeStep = (idx: number) => setRouting((p) => p.filter((_, i) => i !== idx));
  const updateStep = (idx: number, patch: Partial<RoutingInput>) =>
    setRouting((p) => p.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!productId || !bomId || !sourceWh || !destWh) {
      setError(t('erp.production.form.fields_required'));
      return;
    }
    if (quantity <= 0) { setError(t('erp.production.form.quantity_positive')); return; }

    await onSubmit({
      product_id: productId,
      bom_id: bomId,
      quantity,
      source_warehouse_id: sourceWh,
      destination_warehouse_id: destWh,
      planned_start_date: plannedStart || null,
      planned_end_date: plannedEnd || null,
      routing: routing
        .filter((r) => r.work_center_id && r.operation_name)
        .map((r, idx) => ({
          work_center_id: r.work_center_id,
          sequence: idx + 1,
          operation_name: r.operation_name,
          planned_duration_hours: r.planned_duration_hours,
        })),
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={t('erp.production.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="mo-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="mo-form" onSubmit={submit} className="space-y-5">
        <FormSection title={t('erp.production.form.header_section')}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label={t('erp.production.form.product')} required value={productId}
              onChange={(e) => { setProductId(e.target.value); setBomId(''); }}>
              <option value="">—</option>
              {products.map((p) => (<option key={p.id} value={p.id}>{p.sku} · {language === 'ar' ? p.name_ar || p.name : p.name}</option>))}
            </Select>
            <Select label={t('erp.production.form.bom')} required value={bomId} onChange={(e) => setBomId(e.target.value)}>
              <option value="">—</option>
              {bomsForProduct.map((b) => (<option key={b.id} value={b.id}>{language === 'ar' ? b.name_ar || b.name : b.name}</option>))}
            </Select>
            <Input label={t('erp.production.form.quantity')} type="number" step="0.0001" min={0.0001} required
              value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            <Select label={t('erp.production.form.source')} required value={sourceWh} onChange={(e) => setSourceWh(e.target.value)}>
              <option value="">—</option>
              {warehouses.map((w) => (<option key={w.id} value={w.id}>{language === 'ar' ? w.name_ar || w.name : w.name}</option>))}
            </Select>
            <Select label={t('erp.production.form.destination')} required value={destWh} onChange={(e) => setDestWh(e.target.value)}>
              <option value="">—</option>
              {warehouses.map((w) => (<option key={w.id} value={w.id}>{language === 'ar' ? w.name_ar || w.name : w.name}</option>))}
            </Select>
            <Input label={t('erp.production.form.planned_start')} type="date" value={plannedStart} onChange={(e) => setPlannedStart(e.target.value)} />
            <Input label={t('erp.production.form.planned_end')} type="date" value={plannedEnd} onChange={(e) => setPlannedEnd(e.target.value)} />
          </div>
        </FormSection>

        <FormSection
          title={t('erp.production.form.routing')}
          description={t('erp.production.form.routing_hint')}
        >
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.production.form.operation')}</th>
                  <th className="px-3 py-2 text-start">{t('erp.production.form.work_center')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.production.form.hours')}</th>
                  <th className="w-0 px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {routing.length === 0 ? (
                  <tr><td colSpan={4} className="px-3 py-6 text-center text-text-secondary">{t('erp.production.form.no_routing')}</td></tr>
                ) : (
                  routing.map((step, idx) => (
                    <tr key={idx} className="border-t border-border">
                      <td className="px-3 py-2">
                        <Input value={step.operation_name} onChange={(e) => updateStep(idx, { operation_name: e.target.value })} />
                      </td>
                      <td className="px-3 py-2">
                        <Select value={step.work_center_id} onChange={(e) => updateStep(idx, { work_center_id: e.target.value })}>
                          <option value="">—</option>
                          {workCenters.map((wc) => (<option key={wc.id} value={wc.id}>{language === 'ar' ? wc.name_ar || wc.name : wc.name} ({wc.cost_per_hour}/h)</option>))}
                        </Select>
                      </td>
                      <td className="px-3 py-2">
                        <Input type="number" step="0.01" min={0} value={step.planned_duration_hours}
                          onChange={(e) => updateStep(idx, { planned_duration_hours: Number(e.target.value) })} className="text-end" />
                      </td>
                      <td className="px-3 py-2">
                        <Button type="button" variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                          onClick={() => removeStep(idx)} aria-label={t('common.delete')} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="border-t border-border px-3 py-2">
              <Button type="button" variant="outline" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={addStep}>
                {t('erp.production.form.add_step')}
              </Button>
            </div>
          </div>
        </FormSection>

        {error ? <p className="text-sm text-accent-danger">{error}</p> : null}
      </form>
    </Modal>
  );
};
