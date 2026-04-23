import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Landmark, PowerOff, Users } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { CenteredSpinner } from '../../../components/ui/Spinner';
import { useLanguage } from '../../../contexts/LanguageContext';
import { saasApi } from '../api';
import { ExtendSubscriptionModal } from '../components/ExtendSubscriptionModal';
import type { ExtendSubscriptionPayload } from '../types';

export const CompanyDetailPage = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const companyQuery = useQuery({
    queryKey: ['saas', 'companies', id],
    queryFn: () => saasApi.companies.show(id),
    enabled: Boolean(id),
  });

  const usageQuery = useQuery({
    queryKey: ['saas', 'companies', id, 'usage'],
    queryFn: () => saasApi.companies.usage(id),
    enabled: Boolean(id),
  });

  const [extendOpen, setExtendOpen] = useState(false);
  const extendMutation = useMutation({
    mutationFn: (payload: ExtendSubscriptionPayload) => saasApi.companies.extend(id, payload),
    onSuccess: async () => {
      setExtendOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['saas', 'companies', id] });
      await queryClient.invalidateQueries({ queryKey: ['saas', 'companies', id, 'usage'] });
      await queryClient.invalidateQueries({ queryKey: ['saas', 'dashboard'] });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: () => saasApi.companies.deactivate(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['saas', 'companies', id] });
      await queryClient.invalidateQueries({ queryKey: ['saas', 'companies'] });
      navigate('/saas/companies');
    },
  });

  if (companyQuery.isLoading || !companyQuery.data) {
    return <CenteredSpinner />;
  }

  const c = companyQuery.data;
  const usage = usageQuery.data;
  const displayName = language === 'ar' ? c.name_ar || c.name : c.name;
  const planLabel = t(`saas.plans.${c.subscription.plan}`);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/saas/companies">
            <Button variant="ghost" size="sm" icon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}>
              {t('saas.companies.title')}
            </Button>
          </Link>
          <h1 className="text-2xl font-semibold text-text-primary">{displayName}</h1>
          <Badge tone={c.is_active ? 'success' : 'neutral'}>
            {c.is_active ? t('common.active') : t('common.inactive')}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            icon={<CalendarClock className="h-4 w-4" />}
            onClick={() => setExtendOpen(true)}
          >
            {t('saas.companies.detail.extend')}
          </Button>
          {c.is_active ? (
            <Button
              variant="danger"
              icon={<PowerOff className="h-4 w-4" />}
              loading={deactivateMutation.isPending}
              onClick={() => {
                if (window.confirm(`${t('saas.companies.detail.deactivate')}?`)) {
                  deactivateMutation.mutate();
                }
              }}
            >
              {t('saas.companies.detail.deactivate')}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t('saas.companies.detail.info')} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <InfoRow label={t('saas.companies.form.name')} value={c.name} />
            <InfoRow label={t('saas.companies.form.name_ar')} value={c.name_ar} dir="rtl" />
            <InfoRow label={t('saas.companies.form.address')} value={c.address ?? '—'} />
            <InfoRow label={t('saas.companies.form.address_ar')} value={c.address_ar ?? '—'} dir="rtl" />
            <InfoRow label={t('saas.companies.form.phone')} value={c.phone ?? '—'} />
            <InfoRow label={t('saas.companies.form.email')} value={c.email ?? '—'} />
            <InfoRow label={t('saas.companies.form.tax_number')} value={c.tax_number ?? '—'} />
            <InfoRow label={t('saas.companies.form.currency')} value={c.currency} />
            <InfoRow label={t('saas.companies.form.fiscal_year_start')} value={c.fiscal_year_start} />
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t('saas.companies.detail.subscription')} />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">{t('saas.companies.form.plan')}</span>
                <Badge tone="info">{planLabel}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">{t('saas.companies.table.expires')}</span>
                <span className="text-sm font-medium">{c.subscription.expires_at ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">
                  {c.subscription.is_expired
                    ? t('saas.companies.detail.expired')
                    : c.subscription.days_remaining != null
                      ? t('saas.companies.detail.days_remaining', {
                          count: c.subscription.days_remaining,
                        })
                      : '—'}
                </span>
                <Badge tone={c.subscription.is_expired ? 'danger' : 'success'}>
                  ${c.subscription.price_monthly}/mo
                </Badge>
              </div>
            </CardBody>
          </Card>

          {usage ? (
            <Card>
              <CardHeader title={t('saas.companies.detail.usage')} />
              <CardBody className="space-y-4">
                <UsageBar
                  label={t('saas.companies.table.branches')}
                  used={usage.branches.used}
                  max={usage.branches.max}
                  icon={<Landmark className="h-4 w-4" />}
                />
                <UsageBar
                  label={t('saas.companies.table.users')}
                  used={usage.users.used}
                  max={usage.users.max}
                  icon={<Users className="h-4 w-4" />}
                />
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader title={t('saas.companies.detail.branches')} />
        <CardBody className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-2 text-start">{t('saas.companies.form.name')}</th>
                <th className="px-4 py-2 text-start">{t('saas.companies.form.address')}</th>
                <th className="px-4 py-2 text-start">{t('saas.companies.form.phone')}</th>
                <th className="px-4 py-2 text-start">{t('saas.companies.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {c.branches.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-text-secondary">
                    {t('common.no_data')}
                  </td>
                </tr>
              ) : (
                c.branches.map((b) => (
                  <tr key={b.id} className="border-t border-border">
                    <td className="px-4 py-2">
                      {language === 'ar' ? b.name_ar || b.name : b.name}
                      {b.is_main ? <Badge tone="warning" className="ms-2">Main</Badge> : null}
                    </td>
                    <td className="px-4 py-2 text-text-secondary">{b.address ?? '—'}</td>
                    <td className="px-4 py-2 text-text-secondary">{b.phone ?? '—'}</td>
                    <td className="px-4 py-2">
                      <Badge tone={b.is_active ? 'success' : 'neutral'}>
                        {b.is_active ? t('common.active') : t('common.inactive')}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t('saas.companies.detail.admins')} />
        <CardBody className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-2 text-start">{t('saas.companies.form.name')}</th>
                <th className="px-4 py-2 text-start">{t('saas.companies.form.email')}</th>
                <th className="px-4 py-2 text-start">Last Login</th>
                <th className="px-4 py-2 text-start">{t('saas.companies.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {c.admins.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-text-secondary">
                    {t('common.no_data')}
                  </td>
                </tr>
              ) : (
                c.admins.map((a) => (
                  <tr key={a.id} className="border-t border-border">
                    <td className="px-4 py-2">{a.name}</td>
                    <td className="px-4 py-2 text-text-secondary">{a.email}</td>
                    <td className="px-4 py-2 text-text-secondary">
                      {a.last_login_at ? a.last_login_at.slice(0, 19).replace('T', ' ') : '—'}
                    </td>
                    <td className="px-4 py-2">
                      <Badge tone={a.is_active ? 'success' : 'neutral'}>
                        {a.is_active ? t('common.active') : t('common.inactive')}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <ExtendSubscriptionModal
        open={extendOpen}
        onClose={() => setExtendOpen(false)}
        onSubmit={(p) => extendMutation.mutateAsync(p).then(() => undefined)}
        submitting={extendMutation.isPending}
        currentPlan={c.subscription.plan}
      />
    </div>
  );
};

const InfoRow = ({ label, value, dir }: { label: string; value: string; dir?: 'ltr' | 'rtl' }) => (
  <div>
    <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
    <div className="mt-1 text-sm text-text-primary" dir={dir}>
      {value}
    </div>
  </div>
);

const UsageBar = ({
  label,
  used,
  max,
  icon,
}: {
  label: string;
  used: number;
  max: number;
  icon?: React.ReactNode;
}) => {
  const pct = max === 0 ? 0 : Math.min(100, Math.round((used / max) * 100));
  const tone = pct >= 90 ? 'bg-accent-danger' : pct >= 70 ? 'bg-accent-warning' : 'bg-accent-primary';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-text-secondary">
          {icon}
          {label}
        </span>
        <span className="font-medium text-text-primary">
          {used} / {max}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-bg-secondary">
        <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
