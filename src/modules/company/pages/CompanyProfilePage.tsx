import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { CenteredSpinner } from '../../../components/ui/Spinner';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { companyApi } from '../api';
import type {
  CompanyProfile,
  UpdateProfilePayload,
  UpdateSettingsPayload,
} from '../types';
import { GeographyFields } from '../../geography/components/GeographyFields';
import { PhoneInput } from '../../geography/components/PhoneInput';

export const CompanyProfilePage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: company, isLoading } = useQuery({
    queryKey: ['company', 'profile'],
    queryFn: companyApi.profile,
  });

  const [profileOpen, setProfileOpen] = useState(false);

  const updateProfile = useMutation({
    mutationFn: (payload: UpdateProfilePayload) => companyApi.updateProfile(payload),
    onSuccess: () => {
      setProfileOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['company', 'profile'] });
    },
  });

  const updateSettings = useMutation({
    mutationFn: (payload: UpdateSettingsPayload) => companyApi.updateSettings(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['company', 'profile'] });
    },
  });

  if (isLoading || !company) return <CenteredSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.company.title')}</h1>
        <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setProfileOpen(true)}>
          {t('erp.company.edit')}
        </Button>
      </div>

      <Card>
        <CardHeader
          title={t('erp.company.profile')}
          subtitle={t('erp.company.profile_sub')}
          action={
            <Badge tone={company.is_active ? 'success' : 'neutral'}>
              {company.is_active ? t('common.active') : t('common.inactive')}
            </Badge>
          }
        />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label={t('erp.company.name')} value={company.name} />
          <Field label={t('erp.company.name_ar')} value={company.name_ar} dir="rtl" />
          <Field label={t('erp.company.address')} value={company.address ?? '—'} />
          <Field label={t('erp.company.address_ar')} value={company.address_ar ?? '—'} dir="rtl" />
          <Field label={t('erp.company.phone')} value={company.phone ?? '—'} />
          <Field label={t('erp.company.email')} value={company.email ?? '—'} />
          <Field label={t('erp.company.tax_number')} value={company.tax_number ?? '—'} />
          <Field label={t('erp.company.plan')} value={company.subscription.plan} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title={t('erp.company.settings')}
          subtitle={t('erp.company.settings_sub')}
        />
        <CardBody>
          <SettingsForm
            initial={{ currency: company.currency, fiscal_year_start: company.fiscal_year_start }}
            onSave={(payload) => updateSettings.mutateAsync(payload).then(() => undefined)}
            saving={updateSettings.isPending}
          />
        </CardBody>
      </Card>

      <ProfileEditModal
        open={profileOpen}
        company={company}
        onClose={() => setProfileOpen(false)}
        onSave={(p) => updateProfile.mutateAsync(p).then(() => undefined)}
        saving={updateProfile.isPending}
      />
    </div>
  );
};

const Field = ({ label, value, dir }: { label: string; value: string; dir?: 'ltr' | 'rtl' }) => (
  <div>
    <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
    <div className="mt-1 text-sm font-medium text-text-primary" dir={dir}>
      {value}
    </div>
  </div>
);

const SettingsForm = ({
  initial,
  onSave,
  saving,
}: {
  initial: { currency: string; fiscal_year_start: string };
  onSave: (payload: UpdateSettingsPayload) => Promise<void>;
  saving?: boolean;
}) => {
  const { t } = useTranslation();
  const [currency, setCurrency] = useState(initial.currency);
  const [fiscal, setFiscal] = useState(initial.fiscal_year_start);

  useEffect(() => {
    setCurrency(initial.currency);
    setFiscal(initial.fiscal_year_start);
  }, [initial.currency, initial.fiscal_year_start]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSave({ currency, fiscal_year_start: fiscal });
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      <Input
        label={t('erp.company.currency')}
        value={currency}
        maxLength={3}
        onChange={(e) => setCurrency(e.target.value.toUpperCase())}
      />
      <Input
        label={t('erp.company.fiscal_year_start')}
        value={fiscal}
        onChange={(e) => setFiscal(e.target.value)}
        hint="MM-DD"
      />
      <div className="flex items-end">
        <Button type="submit" className="w-full" loading={saving}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
};

const ProfileEditModal = ({
  open,
  onClose,
  company,
  onSave,
  saving,
}: {
  open: boolean;
  onClose: () => void;
  company: CompanyProfile;
  onSave: (payload: UpdateProfilePayload) => Promise<void>;
  saving?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<UpdateProfilePayload>({
    name: company.name,
    name_ar: company.name_ar,
    address: company.address ?? '',
    address_ar: company.address_ar ?? '',
    country_id: company.country_id ?? null,
    city_id: company.city_id ?? null,
    district_id: company.district_id ?? null,
    phone: company.phone ?? '',
    email: company.email ?? '',
    tax_number: company.tax_number ?? '',
    logo_url: company.logo_url ?? '',
  });

  useEffect(() => {
    if (open) {
      setForm({
        name: company.name,
        name_ar: company.name_ar,
        address: company.address ?? '',
        address_ar: company.address_ar ?? '',
        country_id: company.country_id ?? null,
        city_id: company.city_id ?? null,
        district_id: company.district_id ?? null,
        phone: company.phone ?? '',
        email: company.email ?? '',
        tax_number: company.tax_number ?? '',
        logo_url: company.logo_url ?? '',
      });
    }
  }, [open, company]);

  const set = <K extends keyof UpdateProfilePayload>(key: K, value: UpdateProfilePayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSave({
      ...form,
      address: form.address || null,
      address_ar: form.address_ar || null,
      phone: form.phone || null,
      email: form.email || null,
      tax_number: form.tax_number || null,
      logo_url: form.logo_url || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t('erp.company.edit')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} type="button">
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="company-profile-form" loading={saving}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="company-profile-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t('erp.company.name')}
            required
            value={form.name ?? ''}
            onChange={(e) => set('name', e.target.value)}
          />
          <Input
            label={t('erp.company.name_ar')}
            required
            value={form.name_ar ?? ''}
            onChange={(e) => set('name_ar', e.target.value)}
            dir="rtl"
          />
          <PhoneInput
            label={t('erp.company.phone')}
            value={form.phone ?? null}
            onChange={(e164) => set('phone', e164 ?? '')}
            countryId={form.country_id ?? null}
            onCountryChange={(id) => set('country_id', id)}
          />
          <Input
            label={t('erp.company.email')}
            type="email"
            value={form.email ?? ''}
            onChange={(e) => set('email', e.target.value)}
          />
          <Input
            label={t('erp.company.tax_number')}
            value={form.tax_number ?? ''}
            onChange={(e) => set('tax_number', e.target.value)}
          />
          <Input
            label={t('erp.company.logo_url')}
            value={form.logo_url ?? ''}
            onChange={(e) => set('logo_url', e.target.value)}
            hint="https://…"
          />
        </div>

        <GeographyFields
          value={{
            country_id: form.country_id ?? null,
            city_id: form.city_id ?? null,
            district_id: form.district_id ?? null,
          }}
          onChange={(next) => setForm((prev) => ({ ...prev, ...next }))}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t('erp.company.address')}
            value={form.address ?? ''}
            onChange={(e) => set('address', e.target.value)}
          />
          <Input
            label={t('erp.company.address_ar')}
            value={form.address_ar ?? ''}
            onChange={(e) => set('address_ar', e.target.value)}
            dir="rtl"
          />
        </div>
      </form>
    </Modal>
  );
};
