import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Factory } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { LanguageToggle } from '../../../components/layout/LanguageToggle';
import { ThemeToggle } from '../../../components/layout/ThemeToggle';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';

export const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const login = useCompanyAuthStore((s) => s.login);
  const clearError = useCompanyAuthStore((s) => s.clearError);
  const error = useCompanyAuthStore((s) => s.error);
  const status = useCompanyAuthStore((s) => s.status);
  const token = useCompanyAuthStore((s) => s.token);

  const [email, setEmail] = useState('admin@acme-factory.local');
  const [password, setPassword] = useState('password');
  const [companyId, setCompanyId] = useState('');
  const [showCompanyField, setShowCompanyField] = useState(false);

  useEffect(() => clearError, [clearError]);

  useEffect(() => {
    if (token && status === 'authenticated') {
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from ?? '/dashboard', { replace: true });
    }
  }, [token, status, location.state, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password, companyId || undefined);
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from ?? '/dashboard', { replace: true });
    } catch (err: unknown) {
      // If the backend asks for company_id, show the field.
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const errors = (err as { response?: { data?: { errors?: Record<string, string[]> } } })
          .response?.data?.errors;
        if (errors?.company_id) setShowCompanyField(true);
      }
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
              <Factory className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-text-primary">{t('erp.login.heading')}</h1>
              <p className="text-sm text-text-secondary">{t('erp.login.subtitle')}</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label={t('erp.login.email')}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label={t('erp.login.password')}
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            {showCompanyField ? (
              <Input
                label={t('erp.login.company_id')}
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                hint={t('erp.login.company_id_hint')}
                required
              />
            ) : null}

            {error ? <p className="text-sm text-accent-danger">{error}</p> : null}

            <Button type="submit" className="w-full" loading={status === 'checking'}>
              {status === 'checking' ? t('erp.login.signing_in') : t('erp.login.sign_in')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
