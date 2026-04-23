import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { CenteredSpinner } from '../../../components/ui/Spinner';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { usersApi } from '../api';
import { UserFormModal } from '../components/UserFormModal';
import type {
  AuthUser,
  StoreUserPayload,
  UpdateUserPayload,
  UserListFilters,
  UserRole,
} from '../types';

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

export const UsersPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<UserListFilters>({ page: 1, per_page: 15 });
  const [searchDraft, setSearchDraft] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<AuthUser | null>(null);
  const [toDelete, setToDelete] = useState<AuthUser | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string> | null>(null);

  const query = useQuery({
    queryKey: ['users', filters],
    queryFn: () => usersApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['users'] });

  const createMutation = useMutation({
    mutationFn: (payload: StoreUserPayload) => usersApi.create(payload),
    onSuccess: async () => {
      setAddOpen(false);
      setFormErrors(null);
      await invalidate();
    },
    onError: (err) => setFormErrors(collectErrors(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
      usersApi.update(id, payload),
    onSuccess: async () => {
      setEditing(null);
      setFormErrors(null);
      await invalidate();
    },
    onError: (err) => setFormErrors(collectErrors(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => usersApi.deactivate(id),
    onSuccess: async () => {
      setToDelete(null);
      await invalidate();
    },
  });

  const applySearch = () =>
    setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));

  const rows = query.data?.data ?? [];
  const pagination = query.data?.meta;
  const isEmpty = useMemo(
    () => !query.isLoading && rows.length === 0,
    [query.isLoading, rows.length],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.users.title')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
          {t('erp.users.add')}
        </Button>
      </div>

      <Card>
        <CardHeader
          title={t('common.search')}
          action={
            <div className="flex gap-2">
              <Select
                value={filters.role ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    role: (e.target.value as UserRole) || '',
                    page: 1,
                  }))
                }
                aria-label={t('erp.users.form.role')}
              >
                <option value="">{t('erp.users.filters.any_role')}</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`erp.users.roles.${r}`)}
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
                aria-label={t('common.status')}
              >
                <option value="">{t('erp.users.filters.any_status')}</option>
                <option value="true">{t('common.active')}</option>
                <option value="false">{t('common.inactive')}</option>
              </Select>
            </div>
          }
        />
        <CardBody className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Input
              placeholder={t('erp.users.filters.search_placeholder')}
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)}
              className="max-w-md"
            />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>
              {t('common.search')}
            </Button>
          </div>

          {query.isLoading && !query.data ? (
            <CenteredSpinner />
          ) : isEmpty ? (
            <div className="py-16 text-center text-text-secondary">{t('common.no_data')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                  <tr>
                    <th className="px-4 py-2 text-start">{t('erp.users.form.name')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.users.form.email')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.users.form.role')}</th>
                    <th className="px-4 py-2 text-end">{t('erp.users.table.branches')}</th>
                    <th className="px-4 py-2 text-start">{t('common.status')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.users.table.last_login')}</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id} className="border-t border-border hover:bg-bg-secondary/40">
                      <td className="px-4 py-2 font-medium">{u.name}</td>
                      <td className="px-4 py-2 text-text-secondary">{u.email}</td>
                      <td className="px-4 py-2">
                        <Badge tone={u.role === 'company_admin' ? 'info' : 'neutral'}>
                          {t(`erp.users.roles.${u.role}`)}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-end text-text-secondary">
                        {u.allowed_branches.length}
                      </td>
                      <td className="px-4 py-2">
                        <Badge tone={u.is_active ? 'success' : 'neutral'}>
                          {u.is_active ? t('common.active') : t('common.inactive')}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-text-secondary">
                        {u.last_login_at ? u.last_login_at.slice(0, 19).replace('T', ' ') : '—'}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Pencil className="h-3.5 w-3.5" />}
                            onClick={() => setEditing(u)}
                            aria-label={t('common.edit')}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            onClick={() => setToDelete(u)}
                            disabled={!u.is_active}
                            aria-label={t('common.delete')}
                          />
                        </div>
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

      <UserFormModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setFormErrors(null);
        }}
        onSubmit={(p) =>
          createMutation.mutateAsync(p as StoreUserPayload).then(() => undefined)
        }
        submitting={createMutation.isPending}
        errors={formErrors}
      />

      <UserFormModal
        open={!!editing}
        initial={editing}
        onClose={() => {
          setEditing(null);
          setFormErrors(null);
        }}
        onSubmit={(p) =>
          editing
            ? updateMutation.mutateAsync({ id: editing.id, payload: p }).then(() => undefined)
            : Promise.resolve()
        }
        submitting={updateMutation.isPending}
        errors={formErrors}
      />

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        size="sm"
        title={t('erp.users.delete_confirm_title')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => toDelete && deleteMutation.mutate(toDelete.id)}
            >
              {t('common.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          {t('erp.users.delete_confirm_body', { name: toDelete?.name ?? '' })}
        </p>
      </Modal>
    </div>
  );
};

const collectErrors = (error: unknown): Record<string, string> | null => {
  if (typeof error !== 'object' || error === null || !('response' in error)) return null;
  const errors = (error as { response?: { data?: { errors?: Record<string, string[]> } } })
    .response?.data?.errors;
  if (!errors) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(errors)) {
    if (Array.isArray(v) && v[0]) out[k] = v[0];
  }
  return out;
};
