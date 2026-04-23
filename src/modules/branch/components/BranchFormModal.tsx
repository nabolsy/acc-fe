import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import type { Branch, StoreBranchPayload } from '../types';

interface BranchFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreBranchPayload) => Promise<void>;
  submitting?: boolean;
  initial?: Branch | null;
  errors?: Record<string, string> | null;
}

const emptyForm = (): StoreBranchPayload => ({
  name: '',
  name_ar: '',
  address: '',
  address_ar: '',
  phone: '',
});

export const BranchFormModal = ({
  open,
  onClose,
  onSubmit,
  submitting,
  initial,
  errors,
}: BranchFormModalProps) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<StoreBranchPayload>(emptyForm());

  useEffect(() => {
    if (!open) return;
    setForm(
      initial
        ? {
            name: initial.name,
            name_ar: initial.name_ar,
            address: initial.address ?? '',
            address_ar: initial.address_ar ?? '',
            phone: initial.phone ?? '',
          }
        : emptyForm(),
    );
  }, [open, initial]);

  const set = <K extends keyof StoreBranchPayload>(key: K, value: StoreBranchPayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      address: form.address || null,
      address_ar: form.address_ar || null,
      phone: form.phone || null,
    });
  };

  const title = initial ? t('erp.branch.edit') : t('erp.branch.add');

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} type="button">
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="branch-form" loading={submitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="branch-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t('erp.branch.name')}
          required
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          error={errors?.name}
        />
        <Input
          label={t('erp.branch.name_ar')}
          required
          value={form.name_ar}
          onChange={(e) => set('name_ar', e.target.value)}
          dir="rtl"
          error={errors?.name_ar}
        />
        <Input
          label={t('erp.branch.address')}
          value={form.address ?? ''}
          onChange={(e) => set('address', e.target.value)}
        />
        <Input
          label={t('erp.branch.address_ar')}
          value={form.address_ar ?? ''}
          onChange={(e) => set('address_ar', e.target.value)}
          dir="rtl"
        />
        <Input
          label={t('erp.branch.phone')}
          value={form.phone ?? ''}
          onChange={(e) => set('phone', e.target.value)}
        />
      </form>
    </Modal>
  );
};
