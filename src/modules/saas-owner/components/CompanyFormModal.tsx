import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import type { CreateCompanyPayload, SubscriptionPlan } from '../types';

interface CompanyFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateCompanyPayload) => Promise<void>;
  submitting?: boolean;
  errors?: Record<string, string> | null;
}

const emptyForm = (): CreateCompanyPayload => ({
  name: '',
  name_ar: '',
  address: '',
  address_ar: '',
  phone: '',
  email: '',
  tax_number: '',
  currency: 'USD',
  fiscal_year_start: '01-01',
  subscription_plan: 'trial',
  subscription_duration_days: 30,
  max_branches: undefined,
  max_users: undefined,
  admin_name: '',
  admin_name_ar: '',
  admin_email: '',
  admin_password: '',
});

const PLANS: SubscriptionPlan[] = ['trial', 'basic', 'professional', 'enterprise'];

export const CompanyFormModal = ({ open, onClose, onSubmit, submitting, errors }: CompanyFormModalProps) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<CreateCompanyPayload>(emptyForm());

  useEffect(() => {
    if (!open) setForm(emptyForm());
  }, [open]);

  const set = <K extends keyof CreateCompanyPayload>(key: K, value: CreateCompanyPayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      address: form.address || null,
      address_ar: form.address_ar || null,
      phone: form.phone || null,
      email: form.email || null,
      tax_number: form.tax_number || null,
      admin_name_ar: form.admin_name_ar || undefined,
      max_branches: form.max_branches || undefined,
      max_users: form.max_users || undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t('saas.companies.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} type="button">
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="company-form" loading={submitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="company-form" onSubmit={submit} className="space-y-6">
        <section>
          <h4 className="mb-3 text-sm font-semibold text-text-secondary">
            {t('saas.companies.form.section_company')}
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t('saas.companies.form.name')}
              required
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              error={errors?.name}
            />
            <Input
              label={t('saas.companies.form.name_ar')}
              required
              value={form.name_ar}
              onChange={(e) => set('name_ar', e.target.value)}
              dir="rtl"
              error={errors?.name_ar}
            />
            <Input
              label={t('saas.companies.form.address')}
              value={form.address ?? ''}
              onChange={(e) => set('address', e.target.value)}
            />
            <Input
              label={t('saas.companies.form.address_ar')}
              value={form.address_ar ?? ''}
              onChange={(e) => set('address_ar', e.target.value)}
              dir="rtl"
            />
          </div>
        </section>

        <section>
          <h4 className="mb-3 text-sm font-semibold text-text-secondary">
            {t('saas.companies.form.section_contact')}
          </h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label={t('saas.companies.form.phone')}
              value={form.phone ?? ''}
              onChange={(e) => set('phone', e.target.value)}
            />
            <Input
              label={t('saas.companies.form.email')}
              type="email"
              value={form.email ?? ''}
              onChange={(e) => set('email', e.target.value)}
            />
            <Input
              label={t('saas.companies.form.tax_number')}
              value={form.tax_number ?? ''}
              onChange={(e) => set('tax_number', e.target.value)}
            />
          </div>
        </section>

        <section>
          <h4 className="mb-3 text-sm font-semibold text-text-secondary">
            {t('saas.companies.form.section_subscription')}
          </h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label={t('saas.companies.form.plan')}
              required
              value={form.subscription_plan}
              onChange={(e) => set('subscription_plan', e.target.value as SubscriptionPlan)}
              error={errors?.subscription_plan}
            >
              {PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {t(`saas.plans.${plan}`)}
                </option>
              ))}
            </Select>
            <Input
              label={t('saas.companies.form.duration_days')}
              type="number"
              min={1}
              value={form.subscription_duration_days ?? ''}
              onChange={(e) => set('subscription_duration_days', Number(e.target.value) || undefined)}
            />
            <Input
              label={t('saas.companies.form.currency')}
              value={form.currency ?? 'USD'}
              maxLength={3}
              onChange={(e) => set('currency', e.target.value.toUpperCase())}
            />
            <Input
              label={t('saas.companies.form.max_branches')}
              type="number"
              min={1}
              value={form.max_branches ?? ''}
              onChange={(e) => set('max_branches', Number(e.target.value) || undefined)}
            />
            <Input
              label={t('saas.companies.form.max_users')}
              type="number"
              min={1}
              value={form.max_users ?? ''}
              onChange={(e) => set('max_users', Number(e.target.value) || undefined)}
            />
            <Input
              label={t('saas.companies.form.fiscal_year_start')}
              value={form.fiscal_year_start ?? '01-01'}
              onChange={(e) => set('fiscal_year_start', e.target.value)}
              hint="MM-DD"
            />
          </div>
        </section>

        <section>
          <h4 className="mb-3 text-sm font-semibold text-text-secondary">
            {t('saas.companies.form.section_admin')}
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t('saas.companies.form.admin_name')}
              required
              value={form.admin_name}
              onChange={(e) => set('admin_name', e.target.value)}
              error={errors?.admin_name}
            />
            <Input
              label={t('saas.companies.form.admin_name_ar')}
              value={form.admin_name_ar ?? ''}
              onChange={(e) => set('admin_name_ar', e.target.value)}
              dir="rtl"
            />
            <Input
              label={t('saas.companies.form.admin_email')}
              type="email"
              required
              value={form.admin_email}
              onChange={(e) => set('admin_email', e.target.value)}
              error={errors?.admin_email}
            />
            <Input
              label={t('saas.companies.form.admin_password')}
              type="password"
              required
              minLength={8}
              value={form.admin_password}
              onChange={(e) => set('admin_password', e.target.value)}
              error={errors?.admin_password}
            />
          </div>
        </section>
      </form>
    </Modal>
  );
};
