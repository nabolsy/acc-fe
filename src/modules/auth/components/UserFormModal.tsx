import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { useLanguage } from '../../../contexts/LanguageContext';
import type { AuthUser, StoreUserPayload, UpdateUserPayload, UserRole } from '../types';

const ROLES: UserRole[] = [
  'company_admin',
  'branch_manager',
  'accountant',
  'sales',
  'purchasing',
  'warehouse',
  'production',
  'viewer',
];

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: AuthUser | null;
  onSubmit: (payload: StoreUserPayload | UpdateUserPayload) => Promise<void>;
  submitting?: boolean;
  errors?: Record<string, string> | null;
}

interface FormState {
  name: string;
  name_ar: string;
  email: string;
  password: string;
  role: UserRole;
  allowed_branches: string[];
  preferred_language: 'ar' | 'en';
  preferred_theme: 'light' | 'dark';
  is_active: boolean;
}

const emptyForm = (): FormState => ({
  name: '',
  name_ar: '',
  email: '',
  password: '',
  role: 'viewer',
  allowed_branches: [],
  preferred_language: 'ar',
  preferred_theme: 'light',
  is_active: true,
});

export const UserFormModal = ({
  open,
  onClose,
  initial,
  onSubmit,
  submitting,
  errors,
}: UserFormModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const allowedBranches = useCompanyAuthStore((s) => s.allowedBranches);
  // An admin should be able to grant access to any branch in the company,
  // not just the branches they themselves can access. For the seeded demo
  // these are the same, but long-term the users-API should return the
  // full branch list. For now we use allowedBranches — Phase 2.4 ships
  // a Branches page too and we could refactor to reuse that query.

  const [form, setForm] = useState<FormState>(emptyForm());

  useEffect(() => {
    if (!open) return;
    setForm(
      initial
        ? {
            name: initial.name,
            name_ar: initial.name_ar ?? '',
            email: initial.email,
            password: '',
            role: initial.role,
            allowed_branches: initial.allowed_branches,
            preferred_language: initial.preferred_language,
            preferred_theme: initial.preferred_theme,
            is_active: initial.is_active,
          }
        : emptyForm(),
    );
  }, [open, initial]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleBranch = (branchId: string) => {
    setForm((prev) => {
      const has = prev.allowed_branches.includes(branchId);
      return {
        ...prev,
        allowed_branches: has
          ? prev.allowed_branches.filter((b) => b !== branchId)
          : [...prev.allowed_branches, branchId],
      };
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (initial) {
      const payload: UpdateUserPayload = {
        name: form.name,
        name_ar: form.name_ar || null,
        email: form.email,
        role: form.role,
        allowed_branches: form.allowed_branches,
        preferred_language: form.preferred_language,
        preferred_theme: form.preferred_theme,
        is_active: form.is_active,
      };
      if (form.password) payload.password = form.password;
      await onSubmit(payload);
    } else {
      const payload: StoreUserPayload = {
        name: form.name,
        name_ar: form.name_ar || null,
        email: form.email,
        password: form.password,
        role: form.role,
        allowed_branches: form.allowed_branches,
        preferred_language: form.preferred_language,
        preferred_theme: form.preferred_theme,
      };
      await onSubmit(payload);
    }
  };

  const title = initial ? t('erp.users.edit') : t('erp.users.add');

  const branchOptions = useMemo(() => allowedBranches, [allowedBranches]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="user-form" loading={submitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t('erp.users.form.name')}
            required
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            error={errors?.name}
          />
          <Input
            label={t('erp.users.form.name_ar')}
            value={form.name_ar}
            onChange={(e) => set('name_ar', e.target.value)}
            dir="rtl"
            error={errors?.name_ar}
          />
          <Input
            label={t('erp.users.form.email')}
            type="email"
            required
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            error={errors?.email}
          />
          <Input
            label={
              initial
                ? t('erp.users.form.password_optional')
                : t('erp.users.form.password')
            }
            type="password"
            minLength={8}
            required={!initial}
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            hint={initial ? t('erp.users.form.password_hint') : undefined}
            error={errors?.password}
          />
          <Select
            label={t('erp.users.form.role')}
            required
            value={form.role}
            onChange={(e) => set('role', e.target.value as UserRole)}
            error={errors?.role}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`erp.users.roles.${r}`)}
              </option>
            ))}
          </Select>
          {initial ? (
            <Select
              label={t('common.status')}
              value={form.is_active ? '1' : '0'}
              onChange={(e) => set('is_active', e.target.value === '1')}
            >
              <option value="1">{t('common.active')}</option>
              <option value="0">{t('common.inactive')}</option>
            </Select>
          ) : null}
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-text-primary">
            {t('erp.users.form.allowed_branches')}
            <span className="ms-1 text-accent-danger">*</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {branchOptions.length === 0 ? (
              <span className="text-sm text-text-secondary">{t('common.no_data')}</span>
            ) : (
              branchOptions.map((b) => {
                const active = form.allowed_branches.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleBranch(b.id)}
                    className={
                      active
                        ? 'rounded-full border border-accent-primary bg-accent-primary/10 px-3 py-1 text-sm text-accent-primary'
                        : 'rounded-full border border-border bg-bg-card px-3 py-1 text-sm text-text-secondary hover:border-border-strong'
                    }
                  >
                    {language === 'ar' ? b.name_ar || b.name : b.name}
                  </button>
                );
              })
            )}
          </div>
          {errors?.allowed_branches ? (
            <p className="mt-1 text-xs text-accent-danger">{errors.allowed_branches}</p>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label={t('erp.users.form.preferred_language')}
            value={form.preferred_language}
            onChange={(e) => set('preferred_language', e.target.value as 'ar' | 'en')}
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </Select>
          <Select
            label={t('erp.users.form.preferred_theme')}
            value={form.preferred_theme}
            onChange={(e) => set('preferred_theme', e.target.value as 'light' | 'dark')}
          >
            <option value="light">{t('app.mode_light')}</option>
            <option value="dark">{t('app.mode_dark')}</option>
          </Select>
        </div>
      </form>
    </Modal>
  );
};
