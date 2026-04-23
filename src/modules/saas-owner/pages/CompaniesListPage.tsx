import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { CenteredSpinner } from '../../../components/ui/Spinner';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { useLanguage } from '../../../contexts/LanguageContext';
import { saasApi } from '../api';
import type { CompanyFilters, CreateCompanyPayload, SubscriptionPlan } from '../types';
import { CompanyFormModal } from '../components/CompanyFormModal';

const PLANS: SubscriptionPlan[] = ['trial', 'basic', 'professional', 'enterprise'];

export const CompaniesListPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<CompanyFilters>({ page: 1, per_page: 15 });
  const [searchDraft, setSearchDraft] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string> | null>(null);

  const query = useQuery({
    queryKey: ['saas', 'companies', filters],
    queryFn: () => saasApi.companies.list(filters),
    placeholderData: (prev) => prev,
  });

  const applySearch = () => {
    setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateCompanyPayload) => saasApi.companies.create(payload),
    onSuccess: async () => {
      setFormOpen(false);
      setFormErrors(null);
      await queryClient.invalidateQueries({ queryKey: ['saas', 'companies'] });
      await queryClient.invalidateQueries({ queryKey: ['saas', 'dashboard'] });
    },
    onError: (error: unknown) => {
      if (typeof error === 'object' && error !== null && 'response' in error) {
        const data = (error as { response?: { data?: { errors?: Record<string, string[]> } } })
          .response?.data;
        if (data?.errors) {
          const flat: Record<string, string> = {};
          for (const [k, v] of Object.entries(data.errors)) {
            if (Array.isArray(v) && v[0]) flat[k] = v[0];
          }
          setFormErrors(flat);
          return;
        }
      }
      setFormErrors({ admin_email: 'Unable to save. Check the fields and try again.' });
    },
  });

  const pagination = query.data?.meta;

  const rows = query.data?.data ?? [];

  const isEmpty = useMemo(() => !query.isLoading && rows.length === 0, [query.isLoading, rows.length]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-text-primary">{t('saas.companies.title')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setFormOpen(true)}>
          {t('saas.companies.add')}
        </Button>
      </div>

      <Card>
        <CardHeader
          title={t('common.search')}
          action={
            <div className="flex gap-2">
              <Select
                value={filters.plan ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, plan: (e.target.value as SubscriptionPlan) || '', page: 1 }))
                }
                aria-label={t('saas.companies.filters.plan')}
              >
                <option value="">{t('saas.companies.filters.any_plan')}</option>
                {PLANS.map((p) => (
                  <option key={p} value={p}>
                    {t(`saas.plans.${p}`)}
                  </option>
                ))}
              </Select>
              <Select
                value={filters.status ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    status: (e.target.value as 'true' | 'false' | '') || '',
                    page: 1,
                  }))
                }
                aria-label={t('saas.companies.filters.status')}
              >
                <option value="">{t('saas.companies.filters.any_status')}</option>
                <option value="true">{t('common.active')}</option>
                <option value="false">{t('common.inactive')}</option>
              </Select>
            </div>
          }
        />
        <CardBody className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Input
              placeholder={t('saas.companies.filters.search_placeholder')}
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)}
              className="max-w-md"
            />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>
              {t('common.search')}
            </Button>
          </div>

          {query.isLoading ? (
            <CenteredSpinner />
          ) : isEmpty ? (
            <div className="py-16 text-center text-text-secondary">{t('common.no_data')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                  <tr>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.name')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.plan')}</th>
                    <th className="px-4 py-2 text-end">{t('saas.companies.table.branches')}</th>
                    <th className="px-4 py-2 text-end">{t('saas.companies.table.users')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.expires')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.status')}</th>
                    <th className="px-4 py-2 text-start">{t('saas.companies.table.created')}</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-t border-border hover:bg-bg-secondary/40">
                      <td className="px-4 py-2">
                        <div className="font-medium text-text-primary">
                          {language === 'ar' ? row.name_ar || row.name : row.name}
                        </div>
                        <div className="text-xs text-text-secondary">{row.email ?? '—'}</div>
                      </td>
                      <td className="px-4 py-2">
                        <Badge tone="info">{t(`saas.plans.${row.subscription.plan}`)}</Badge>
                      </td>
                      <td className="px-4 py-2 text-end text-text-secondary">
                        {row.branches_count ?? 0} / {row.limits.max_branches}
                      </td>
                      <td className="px-4 py-2 text-end text-text-secondary">
                        {row.users_count ?? 0} / {row.limits.max_users}
                      </td>
                      <td className="px-4 py-2 text-text-secondary">
                        {row.subscription.expires_at ?? '—'}
                      </td>
                      <td className="px-4 py-2">
                        <Badge tone={row.is_active ? 'success' : 'neutral'}>
                          {row.is_active ? t('common.active') : t('common.inactive')}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-text-secondary">
                        {row.created_at.slice(0, 10)}
                      </td>
                      <td className="px-4 py-2 text-end">
                        <Link to={`/saas/companies/${row.id}`}>
                          <Button variant="ghost" size="sm">
                            {t('common.view')}
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && pagination.last_page > 1 ? (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <div className="text-xs text-text-secondary">
                {pagination.from ?? 0}–{pagination.to ?? 0} / {pagination.total}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.current_page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
                  icon={<ChevronLeft className="h-4 w-4 rtl:rotate-180" />}
                >
                  {pagination.current_page - 1}
                </Button>
                <span className="px-3 text-sm font-medium">{pagination.current_page}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.current_page >= pagination.last_page}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
                >
                  {pagination.current_page + 1}
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>

      <CompanyFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setFormErrors(null);
        }}
        onSubmit={async (payload) => {
          setFormErrors(null);
          await createMutation.mutateAsync(payload);
        }}
        submitting={createMutation.isPending}
        errors={formErrors}
      />
    </div>
  );
};
