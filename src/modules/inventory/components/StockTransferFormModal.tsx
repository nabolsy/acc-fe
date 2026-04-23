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
import { productApi } from '../../product/api';
import { warehouseApi } from '../api';
import { useLanguage } from '../../../contexts/LanguageContext';
import type { StockTransfer, StoreStockTransferPayload } from '../types';

interface StockTransferFormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: StockTransfer | null;
  onSubmit: (payload: StoreStockTransferPayload) => Promise<unknown>;
  submitting?: boolean;
}

interface LineInput {
  product_id: string;
  quantity: number;
  lot_number?: string;
  serial_number?: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const StockTransferFormModal = ({
  open, onClose, initial, onSubmit, submitting,
}: StockTransferFormModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: warehouseApi.list,
    enabled: open,
  });
  const { data: productsPage } = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ per_page: 100, status: 'true' }),
    enabled: open,
  });
  const products = productsPage?.data ?? [];

  const [sourceId, setSourceId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [transferDate, setTransferDate] = useState(todayIso());
  const [notes, setNotes] = useState('');
  const [notesAr, setNotesAr] = useState('');
  const [lines, setLines] = useState<LineInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setSourceId(initial.source_warehouse_id);
      setDestinationId(initial.destination_warehouse_id);
      setTransferDate(initial.transfer_date ?? todayIso());
      setNotes(initial.notes ?? '');
      setNotesAr(initial.notes_ar ?? '');
      setLines(
        (initial.lines ?? []).map((l) => ({
          product_id: l.product_id,
          quantity: l.quantity,
          lot_number: l.lot_number ?? undefined,
          serial_number: l.serial_number ?? undefined,
        })),
      );
    } else {
      setSourceId('');
      setDestinationId('');
      setTransferDate(todayIso());
      setNotes('');
      setNotesAr('');
      setLines([{ product_id: '', quantity: 1 }]);
    }
  }, [open, initial]);

  const warehouseOptions = useMemo(
    () =>
      warehouses.map((w) => ({
        value: w.id,
        label: language === 'ar' ? w.name_ar || w.name : w.name,
      })),
    [warehouses, language],
  );

  const addLine = () => setLines((prev) => [...prev, { product_id: '', quantity: 1 }]);
  const removeLine = (idx: number) => setLines((prev) => prev.filter((_, i) => i !== idx));
  const updateLine = (idx: number, patch: Partial<LineInput>) =>
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!sourceId || !destinationId) {
      setError(t('erp.transfers.form.warehouses_required'));
      return;
    }
    if (sourceId === destinationId) {
      setError(t('erp.transfers.form.same_warehouse'));
      return;
    }
    const cleanLines = lines.filter((l) => l.product_id && l.quantity > 0);
    if (cleanLines.length === 0) {
      setError(t('erp.transfers.form.lines_required'));
      return;
    }

    await onSubmit({
      source_warehouse_id: sourceId,
      destination_warehouse_id: destinationId,
      transfer_date: transferDate,
      notes: notes || null,
      notes_ar: notesAr || null,
      lines: cleanLines,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={initial ? t('erp.transfers.edit') : t('erp.transfers.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="transfer-form" loading={submitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="transfer-form" onSubmit={submit} className="space-y-5">
        <FormSection title={t('erp.transfers.form.section_header')}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label={t('erp.transfers.form.source')}
              required
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
            >
              <option value="">—</option>
              {warehouseOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            <Select
              label={t('erp.transfers.form.destination')}
              required
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
            >
              <option value="">—</option>
              {warehouseOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            <Input
              label={t('erp.transfers.form.date')}
              type="date"
              required
              value={transferDate}
              onChange={(e) => setTransferDate(e.target.value)}
            />
          </div>
        </FormSection>

        <FormSection
          title={t('erp.transfers.form.lines')}
          description={t('erp.transfers.form.lines_hint')}
        >
          <div className="rounded-card border border-border">
            <table className="w-full text-sm">
              <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-3 py-2 text-start">{t('erp.transfers.form.product')}</th>
                  <th className="px-3 py-2 text-end">{t('erp.transfers.form.quantity')}</th>
                  <th className="px-3 py-2 text-start">{t('erp.transfers.form.lot_number')}</th>
                  <th className="px-3 py-2 text-start">{t('erp.transfers.form.serial_number')}</th>
                  <th className="w-0 px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="border-t border-border">
                    <td className="px-3 py-2">
                      <Select
                        value={line.product_id}
                        onChange={(e) => updateLine(idx, { product_id: e.target.value })}
                      >
                        <option value="">—</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} · {language === 'ar' ? p.name_ar || p.name : p.name}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        type="number"
                        step="0.0001"
                        min={0}
                        value={line.quantity}
                        onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                        className="text-end"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={line.lot_number ?? ''}
                        onChange={(e) => updateLine(idx, { lot_number: e.target.value || undefined })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={line.serial_number ?? ''}
                        onChange={(e) => updateLine(idx, { serial_number: e.target.value || undefined })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => removeLine(idx)}
                        disabled={lines.length === 1}
                        aria-label={t('common.delete')}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-border px-3 py-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={addLine}
              >
                {t('erp.transfers.form.add_line')}
              </Button>
            </div>
          </div>
        </FormSection>

        <FormSection title={t('erp.transfers.form.notes_section')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Textarea
              label={t('erp.transfers.form.notes')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Textarea
              label={t('erp.transfers.form.notes_ar')}
              value={notesAr}
              onChange={(e) => setNotesAr(e.target.value)}
              dir="rtl"
            />
          </div>
        </FormSection>

        {error ? <p className="text-sm text-accent-danger">{error}</p> : null}
      </form>
    </Modal>
  );
};
