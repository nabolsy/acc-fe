import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Factory,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';

import { Button } from '../components/ui/Button';
import { BranchSwitcher } from '../components/layout/BranchSwitcher';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { LanguageToggle } from '../components/layout/LanguageToggle';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { Input } from '../components/ui/Input';
import { cn } from '../utils/cn';
import { useCompanyAuthStore } from '../store/companyAuthStore';
import { useLanguage } from '../contexts/LanguageContext';
import { NAV, type NavGroup, type NavLeaf } from './nav';
import type { UserRole } from '../modules/auth/types';

export const MainLayout = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useCompanyAuthStore((s) => s.user);
  const company = useCompanyAuthStore((s) => s.company);
  const logout = useCompanyAuthStore((s) => s.logout);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('factory_erp.sidebar_collapsed') === '1';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    window.localStorage.setItem('factory_erp.sidebar_collapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  void language; // preserves locale-driven re-render of nav labels

  const onLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const companyDisplayName = company
    ? language === 'ar'
      ? company.name_ar || company.name
      : company.name
    : '';

  const sidebarWidth = collapsed ? 'md:w-16' : 'md:w-64';

  return (
    <div className="min-h-screen bg-bg-secondary text-text-primary">
      <div className="flex min-h-screen w-full">
        <aside
          className={cn(
            'hidden shrink-0 flex-col bg-bg-sidebar text-text-inverse md:flex',
            sidebarWidth,
            'transition-[width]',
          )}
        >
          <SidebarInner
            collapsed={collapsed}
            companyDisplayName={companyDisplayName}
            userRole={user?.role}
          />
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex h-full w-72 flex-col bg-bg-sidebar text-text-inverse">
              <div className="flex items-center justify-end px-3 py-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMobileOpen(false)}
                  icon={<X className="h-4 w-4 text-white" />}
                  className="text-white hover:bg-white/5"
                >
                  {t('common.close')}
                </Button>
              </div>
              <SidebarInner
                collapsed={false}
                companyDisplayName={companyDisplayName}
                userRole={user?.role}
              />
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-border bg-bg-primary/80 backdrop-blur">
            <div className="flex items-center gap-3 px-6 py-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileOpen(true)}
                className="md:hidden"
                icon={<Menu className="h-4 w-4" />}
                aria-label={t('erp.nav.open_menu', { defaultValue: 'Open menu' })}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCollapsed((v) => !v)}
                className="hidden md:inline-flex"
                icon={
                  collapsed ? (
                    <PanelLeftOpen className="h-4 w-4 rtl:rotate-180" />
                  ) : (
                    <PanelLeftClose className="h-4 w-4 rtl:rotate-180" />
                  )
                }
                aria-label={t('erp.nav.toggle_sidebar', { defaultValue: 'Toggle sidebar' })}
              />

              <div className="hidden min-w-0 lg:block">
                <Breadcrumbs />
              </div>

              <div className="hidden min-w-0 flex-1 md:block lg:max-w-md">
                <div className="relative">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                  <Input
                    type="search"
                    placeholder={t('common.search')}
                    className="ps-9"
                    aria-label={t('common.search')}
                  />
                </div>
              </div>

              <div className="ms-auto flex items-center gap-2">
                <ThemeToggle />
                <LanguageToggle />
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Bell className="h-4 w-4" />}
                  aria-label="Notifications"
                  className="relative"
                >
                  <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-accent-danger" />
                </Button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 rounded-lg border border-border bg-bg-card px-2 py-1.5 text-sm hover:border-border-strong"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-primary text-xs font-semibold text-white">
                      {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </span>
                    <span className="hidden max-w-[120px] truncate sm:inline">{user?.name}</span>
                    <ChevronDown
                      className={cn('h-3.5 w-3.5 transition', userMenuOpen && 'rotate-180')}
                    />
                  </button>
                  {userMenuOpen ? (
                    <div className="absolute end-0 top-[calc(100%+4px)] z-20 w-52 overflow-hidden rounded-lg border border-border bg-bg-card shadow-lg">
                      <div className="border-b border-border px-3 py-2">
                        <div className="text-sm font-medium">{user?.name}</div>
                        <div className="truncate text-xs text-text-secondary">{user?.email}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate('/profile');
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-text-primary transition hover:bg-bg-secondary"
                      >
                        {t('erp.nav.profile')}
                      </button>
                      <button
                        type="button"
                        onClick={onLogout}
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-accent-danger transition hover:bg-bg-secondary"
                      >
                        <LogOut className="h-4 w-4" />
                        {t('erp.sign_out')}
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="border-t border-border bg-bg-primary/50 px-6 py-2 lg:hidden">
              <Breadcrumbs />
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

const SidebarInner = ({
  collapsed,
  companyDisplayName,
  userRole,
}: {
  collapsed: boolean;
  companyDisplayName: string;
  userRole: UserRole | undefined;
}) => {
  const { t } = useTranslation();
  const location = useLocation();

  const isVisible = (node: NavGroup | NavLeaf): boolean =>
    !node.requireRoles || (userRole != null && node.requireRoles.includes(userRole));

  // Accordion behaviour: only one nav group expanded at a time. We start
  // with whichever group contains the current route (or null if the user
  // is on a top-level page). Clicking a group sets itself as the open one;
  // clicking it again closes all groups.
  const groupContainingRoute = NAV.find(
    (g) => g.children?.some((c) => location.pathname.startsWith(c.to)),
  )?.label ?? null;
  const [openGroup, setOpenGroup] = useState<string | null>(groupContainingRoute);

  useEffect(() => {
    if (groupContainingRoute) setOpenGroup(groupContainingRoute);
  }, [groupContainingRoute]);

  return (
    <>
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-primary text-white">
          <Factory className="h-5 w-5" />
        </span>
        {!collapsed ? (
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{companyDisplayName}</div>
            <div className="text-xs text-white/60">{t('app.name')}</div>
          </div>
        ) : null}
      </div>

      {!collapsed ? (
        <div className="px-3 pt-3">
          <BranchSwitcher />
        </div>
      ) : null}

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV.filter(isVisible).map((item) =>
          item.children ? (
            <NavGroupItem
              key={item.label}
              item={item}
              collapsed={collapsed}
              userRole={userRole}
              open={openGroup === item.label}
              onToggle={() =>
                setOpenGroup((v) => (v === item.label ? null : item.label))
              }
            />
          ) : (
            <SingleLeaf key={item.label} item={item} collapsed={collapsed} />
          ),
        )}
      </nav>
    </>
  );
};

const SingleLeaf = ({ item, collapsed }: { item: NavGroup; collapsed: boolean }) => {
  const { t } = useTranslation();
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to!}
      title={collapsed ? t(item.label) : undefined}
      className={({ isActive }) =>
        cn(
          'my-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition',
          collapsed && 'justify-center',
          isActive
            ? 'bg-white/10 text-white'
            : 'text-white/70 hover:bg-white/5 hover:text-white',
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed ? <span className="truncate">{t(item.label)}</span> : null}
    </NavLink>
  );
};

const NavGroupItem = ({
  item,
  collapsed,
  userRole,
  open,
  onToggle,
}: {
  item: NavGroup;
  collapsed: boolean;
  userRole: UserRole | undefined;
  open: boolean;
  onToggle: () => void;
}) => {
  const { t } = useTranslation();
  const location = useLocation();
  const Icon = item.icon;

  const visibleChildren =
    item.children?.filter(
      (c) => !c.requireRoles || (userRole != null && c.requireRoles.includes(userRole)),
    ) ?? [];

  const childActive = visibleChildren.some((c) => location.pathname.startsWith(c.to));

  if (visibleChildren.length === 0) return null;

  if (collapsed) {
    return (
      <NavLink
        to={visibleChildren[0].to}
        title={t(item.label)}
        className={({ isActive }) =>
          cn(
            'my-0.5 flex justify-center rounded-lg px-3 py-2 text-sm transition',
            isActive || childActive
              ? 'bg-white/10 text-white'
              : 'text-white/70 hover:bg-white/5 hover:text-white',
          )
        }
      >
        <Icon className="h-4 w-4" />
      </NavLink>
    );
  }

  return (
    <div className="my-0.5">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition',
          childActive
            ? 'bg-white/10 text-white'
            : 'text-white/70 hover:bg-white/5 hover:text-white',
        )}
      >
        <span className="flex items-center gap-3">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate">{t(item.label)}</span>
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-white/60 transition',
            open && 'rotate-180',
          )}
        />
      </button>
      {open ? (
        <div className="ms-6 mt-1 space-y-0.5 border-s border-white/10 ps-3">
          {visibleChildren.map((child) => (
            <NavLink
              key={child.to}
              to={child.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition',
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-white/60 hover:bg-white/5 hover:text-white',
                )
              }
            >
              <span className="truncate">{t(child.label)}</span>
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
};
