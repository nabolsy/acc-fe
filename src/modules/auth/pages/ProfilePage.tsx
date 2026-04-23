import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import type { ChangePasswordPayload, UpdateProfilePayload } from '../types';

export const ProfilePage = () => {
  const { t } = useTranslation();
  const user = useCompanyAuthStore((s) => s.user);
  const updateProfile = useCompanyAuthStore((s) => s.updateProfile);
  const changePassword = useCompanyAuthStore((s) => s.changePassword);
  const { setTheme } = useTheme();
  const { setLanguage } = useLanguage();

  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? '',
    name_ar: user?.name_ar ?? '',
    preferred_language: user?.preferred_language ?? 'ar',
    preferred_theme: user?.preferred_theme ?? 'light',
  });
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      name: user.name,
      name_ar: user.name_ar ?? '',
      preferred_language: user.preferred_language,
      preferred_theme: user.preferred_theme,
    });
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfile(payload),
    onSuccess: (_, payload) => {
      // Explicit save — apply the new preferences to the running UI so the
      // user sees the change they just saved (otherwise the app only
      // re-applies preferences on the next login).
      if (payload.preferred_theme) setTheme(payload.preferred_theme);
      if (payload.preferred_language) setLanguage(payload.preferred_language);
      setProfileMsg(t('erp.profile.saved'));
    },
    onError: () => setProfileMsg(t('erp.profile.save_failed')),
  });

  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const pwMutation = useMutation({
    mutationFn: (payload: ChangePasswordPayload) => changePassword(payload),
    onSuccess: () => {
      setPwForm({ current: '', next: '', confirm: '' });
      setPwMsg({ ok: true, text: t('erp.profile.password_changed') });
    },
    onError: (err: unknown) => {
      const msg =
        (typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : null) ?? t('erp.profile.password_change_failed');
      setPwMsg({ ok: false, text: msg });
    },
  });

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    profileMutation.mutate({
      name: profileForm.name,
      name_ar: profileForm.name_ar || null,
      preferred_language: profileForm.preferred_language,
      preferred_theme: profileForm.preferred_theme,
    });
  };

  const savePassword = (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.next !== pwForm.confirm) {
      setPwMsg({ ok: false, text: t('erp.profile.password_mismatch') });
      return;
    }
    pwMutation.mutate({
      current_password: pwForm.current,
      new_password: pwForm.next,
      new_password_confirmation: pwForm.confirm,
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{t('erp.profile.title')}</h1>

      <Card>
        <CardHeader title={t('erp.profile.details')} subtitle={user?.email ?? ''} />
        <CardBody>
          <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t('erp.users.form.name')}
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label={t('erp.users.form.name_ar')}
              value={profileForm.name_ar}
              onChange={(e) => setProfileForm((p) => ({ ...p, name_ar: e.target.value }))}
              dir="rtl"
            />
            <Select
              label={t('erp.users.form.preferred_language')}
              value={profileForm.preferred_language}
              onChange={(e) =>
                setProfileForm((p) => ({
                  ...p,
                  preferred_language: e.target.value as 'ar' | 'en',
                }))
              }
            >
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </Select>
            <Select
              label={t('erp.users.form.preferred_theme')}
              value={profileForm.preferred_theme}
              onChange={(e) =>
                setProfileForm((p) => ({
                  ...p,
                  preferred_theme: e.target.value as 'light' | 'dark',
                }))
              }
            >
              <option value="light">{t('app.mode_light')}</option>
              <option value="dark">{t('app.mode_dark')}</option>
            </Select>

            <div className="sm:col-span-2 flex items-center justify-between gap-3">
              {profileMsg ? (
                <p className="text-sm text-text-secondary">{profileMsg}</p>
              ) : (
                <span />
              )}
              <Button type="submit" loading={profileMutation.isPending}>
                {t('common.save')}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t('erp.profile.change_password')} />
        <CardBody>
          <form onSubmit={savePassword} className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t('erp.profile.current_password')}
              type="password"
              required
              value={pwForm.current}
              onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
              className="sm:col-span-2"
            />
            <Input
              label={t('erp.profile.new_password')}
              type="password"
              required
              minLength={8}
              value={pwForm.next}
              onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
            />
            <Input
              label={t('erp.profile.confirm_password')}
              type="password"
              required
              minLength={8}
              value={pwForm.confirm}
              onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
            />

            <div className="sm:col-span-2 flex items-center justify-between gap-3">
              {pwMsg ? (
                <p className={pwMsg.ok ? 'text-sm text-accent-success' : 'text-sm text-accent-danger'}>
                  {pwMsg.text}
                </p>
              ) : (
                <span />
              )}
              <Button type="submit" loading={pwMutation.isPending}>
                {t('erp.profile.change_password')}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};
