import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Building2, CreditCard, LayoutDashboard, LogOut, Settings, ShieldCheck } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { LanguageToggle } from '../../../components/layout/LanguageToggle';
import { ThemeToggle } from '../../../components/layout/ThemeToggle';
import { cn } from '../../../utils/cn';
import { useSaasAuthStore } from '../../../store/saasAuthStore';

export const SaaSOwnerLayout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const owner = useSaasAuthStore((s) => s.owner);
  const logout = useSaasAuthStore((s) => s.logout);

  const navItems = [
    { to: '/saas/dashboard', label: t('saas.nav.dashboard'), icon: LayoutDashboard },
    { to: '/saas/companies', label: t('saas.nav.companies'), icon: Building2 },
    { to: '/saas/billing', label: t('saas.nav.billing'), icon: CreditCard },
    { to: '/saas/settings', label: t('saas.nav.settings'), icon: Settings },
  ];

  const onLogout = async () => {
    await logout();
    navigate('/saas/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg-secondary text-text-primary">
      <div className="flex min-h-screen w-full">
        <aside className="hidden w-64 shrink-0 flex-col bg-bg-sidebar text-text-inverse md:flex">
          <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-primary text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold">{t('saas.console_title')}</div>
              <div className="text-xs text-white/60">{t('app.name')}</div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'my-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition',
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-white/70 hover:bg-white/5 hover:text-white',
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-white/10 px-5 py-4">
            <div className="truncate text-sm font-medium text-white">{owner?.name ?? '—'}</div>
            <div className="truncate text-xs text-white/60">{owner?.email ?? ''}</div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-border bg-bg-primary/80 backdrop-blur">
            <div className="flex items-center justify-between gap-3 px-6 py-3">
              <div className="flex items-center gap-3 md:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent-primary text-white">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold">{t('saas.console_title')}</span>
              </div>
              <div className="ms-auto flex items-center gap-2">
                <ThemeToggle />
                <LanguageToggle />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  icon={<LogOut className="h-4 w-4" />}
                >
                  {t('saas.sign_out')}
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-6 py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
