import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, DateInput, Input, Modal } from '../../../components/ui';
import type { FixedAsset } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const DisposeAssetModal = ({
  asset, onClose, onSubmit, submitting,
}: {
  asset: FixedAsset | null;
  onClose: () => void;
  onSubmit: (p: { disposal_date: string; proceeds: number }) => Promise<void>;
  submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [proceeds, setProceeds] = useState(0);

  useEffect(() => {
    if (asset) { setDate(today); setProceeds(0); }
  }, [asset?.id]);  // eslint-disable-line react-hooks/exhaustive-deps

  if (!asset) return null;
  const book = Number(asset.purchase_cost) - Number(asset.accumulated_depreciation);
  const gainLoss = proceeds - book;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ disposal_date: date, proceeds });
  };

  return (
    <Modal open={true} onClose={onClose} size="sm" title={t('erp.fa.dispose.title')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="dispose-form" loading={submitting}>{t('erp.fa.dispose.confirm')}</Button>
      </>}
    >
      <form id="dispose-form" onSubmit={submit} className="space-y-3">
        <div className="rounded-md border border-border bg-bg-muted/20 px-3 py-2 text-xs">
          <div className="mb-1 font-medium">{asset.asset_code} — {asset.name}</div>
          <div className="text-text-secondary">{t('erp.fa.dispose.cost')}: {fmt(Number(asset.purchase_cost))}</div>
          <div className="text-text-secondary">{t('erp.fa.dispose.accum_depreciation')}: {fmt(Number(asset.accumulated_depreciation))}</div>
          <div className="font-medium">{t('erp.fa.dispose.book_value')}: {fmt(book)}</div>
        </div>
        <DateInput label={t('erp.fa.dispose.date')} required value={date}
          onChange={(e) => setDate(e.target.value)} />
        <Input label={t('erp.fa.dispose.proceeds')} type="number" step="0.01" min={0}
          value={proceeds} onChange={(e) => setProceeds(Number(e.target.value))} />
        <div className={`rounded-md border px-3 py-2 text-sm ${
          gainLoss >= 0 ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'
        }`}>
          {gainLoss >= 0 ? t('erp.fa.dispose.gain') : t('erp.fa.dispose.loss')}: {fmt(Math.abs(gainLoss))}
        </div>
      </form>
    </Modal>
  );
};
