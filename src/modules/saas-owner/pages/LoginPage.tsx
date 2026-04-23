import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { LanguageToggle } from '../../../components/layout/LanguageToggle';
import { ThemeToggle } from '../../../components/layout/ThemeToggle';
import { useSaasAuthStore } from '../../../store/saasAuthStore';

export const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const login = useSaasAuthStore((s) => s.login);
  const clearError = useSaasAuthStore((s) => s.clearError);
  const error = useSaasAuthStore((s) => s.error);
  const status = useSaasAuthStore((s) => s.status);
  const token = useSaasAuthStore((s) => s.token);

  const [email, setEmail] = useState('owner@factory-erp.local');
  const [password, setPassword] = useState('password');

  useEffect(() => clearError, [clearError]);

  useEffect(() => {
    if (token && status === 'authenticated') {
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from ?? '/saas/dashboard', { replace: true });
    }
  }, [token, status, location.state, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from ?? '/saas/dashboard', { replace: true });
    } catch {
      // error is already surfaced via store
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-secondary p-6">
      <div className="absolute end-6 top-6 flex items-center gap-2">
        <ThemeToggle />
        <LanguageToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="rounded-card border border-border bg-bg-card p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-primary text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-text-primary">{t('saas.login_heading')}</h1>
              <p className="text-sm text-text-secondary">{t('saas.login_subtitle')}</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label={t('saas.email')}
              type="email"
              name="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label={t('saas.password')}
              type="password"
              name="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            {error ? <p className="text-sm text-accent-danger">{error}</p> : null}

            <Button type="submit" className="w-full" loading={status === 'checking'}>
              {status === 'checking' ? t('saas.signing_in') : t('saas.sign_in')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
