import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import type { ExtendSubscriptionPayload, SubscriptionPlan } from '../types';

interface ExtendSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: ExtendSubscriptionPayload) => Promise<void>;
  submitting?: boolean;
  currentPlan?: SubscriptionPlan | null;
}

const PLANS: SubscriptionPlan[] = ['trial', 'basic', 'professional', 'enterprise'];

export const ExtendSubscriptionModal = ({
  open,
  onClose,
  onSubmit,
  submitting,
  currentPlan,
}: ExtendSubscriptionModalProps) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'days' | 'until'>('days');
  const [days, setDays] = useState<number>(30);
  const [until, setUntil] = useState<string>('');
  const [newPlan, setNewPlan] = useState<SubscriptionPlan | ''>('');

  useEffect(() => {
    if (!open) {
      setMode('days');
      setDays(30);
      setUntil('');
      setNewPlan('');
    }
  }, [open]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: ExtendSubscriptionPayload = {};
    if (mode === 'days') payload.days = days;
    else payload.until = until;
    if (newPlan) payload.new_plan = newPlan;
    await onSubmit(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t('saas.companies.extend.title')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} type="button">
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="extend-form" loading={submitting}>
            {t('common.confirm')}
          </Button>
        </>
      }
    >
      <form id="extend-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-2 rounded-lg bg-bg-secondary p-1 text-sm">
          <button
            type="button"
            onClick={() => setMode('days')}
            className={`flex-1 rounded-md px-3 py-1.5 ${mode === 'days' ? 'bg-bg-card shadow-sm' : 'text-text-secondary'}`}
          >
            {t('saas.companies.extend.days')}
          </button>
          <button
            type="button"
            onClick={() => setMode('until')}
            className={`flex-1 rounded-md px-3 py-1.5 ${mode === 'until' ? 'bg-bg-card shadow-sm' : 'text-text-secondary'}`}
          >
            {t('saas.companies.extend.until')}
          </button>
        </div>

        {mode === 'days' ? (
          <Input
            label={t('saas.companies.extend.days')}
            type="number"
            min={1}
            required
            value={days}
            onChange={(e) => setDays(Number(e.target.value) || 1)}
          />
        ) : (
          <Input
            label={t('saas.companies.extend.until')}
            type="date"
            required
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        )}

        <Select
          label={t('saas.companies.extend.change_plan')}
          value={newPlan}
          onChange={(e) => setNewPlan(e.target.value as SubscriptionPlan | '')}
        >
          <option value="">
            {currentPlan ? `${t(`saas.plans.${currentPlan}`)} (current)` : '—'}
          </option>
          {PLANS.filter((p) => p !== currentPlan).map((p) => (
            <option key={p} value={p}>
              {t(`saas.plans.${p}`)}
            </option>
          ))}
        </Select>
      </form>
    </Modal>
  );
};
