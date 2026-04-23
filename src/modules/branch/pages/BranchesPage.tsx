import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Pencil, Plus, Star, Trash2 } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { CenteredSpinner } from '../../../components/ui/Spinner';
import { Modal } from '../../../components/ui/Modal';
import { useLanguage } from '../../../contexts/LanguageContext';
import { branchApi } from '../api';
import { BranchFormModal } from '../components/BranchFormModal';
import type { Branch, StoreBranchPayload, UpdateBranchPayload } from '../types';

export const BranchesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['branches'],
    queryFn: branchApi.list,
  });

  const [editing, setEditing] = useState<Branch | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Branch | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string> | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['branches'] });

  const createMutation = useMutation({
    mutationFn: (payload: StoreBranchPayload) => branchApi.create(payload),
    onSuccess: async () => {
      setAddOpen(false);
      setFormErrors(null);
      await invalidate();
    },
    onError: (error: unknown) => setFormErrors(collectErrors(error)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateBranchPayload }) =>
      branchApi.update(id, payload),
    onSuccess: async () => {
      setEditing(null);
      setFormErrors(null);
      await invalidate();
    },
    onError: (error: unknown) => setFormErrors(collectErrors(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => branchApi.deactivate(id),
    onSuccess: async () => {
      setToDelete(null);
      await invalidate();
    },
  });

  const setMainMutation = useMutation({
    mutationFn: (id: string) => branchApi.setMain(id),
    onSuccess: () => invalidate(),
  });

  const usage = data?.usage;
  const limitReached = useMemo(
    () => !!usage && usage.used >= usage.max,
    [usage],
  );

  const branches = data?.data ?? [];

  if (isLoading && !data) return <CenteredSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('erp.branch.title')}</h1>
          {usage ? (
            <p className="text-sm text-text-secondary">
              {t('erp.branch.usage', { used: usage.used, max: usage.max })}
            </p>
          ) : null}
        </div>
        <Button
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setAddOpen(true)}
          disabled={limitReached}
          title={limitReached ? t('erp.branch.limit_tooltip') : undefined}
        >
          {t('erp.branch.add')}
        </Button>
      </div>

      {limitReached ? (
        <div className="flex items-start gap-3 rounded-card border border-accent-warning/30 bg-accent-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-accent-warning" />
          <div>
            <div className="font-medium text-text-primary">{t('erp.branch.limit_title')}</div>
            <div className="text-text-secondary">{t('erp.branch.limit_tooltip')}</div>
          </div>
        </div>
      ) : null}

      <Card>
        <CardHeader title={t('erp.branch.list')} />
        <CardBody className="p-0">
          {branches.length === 0 ? (
            <div className="py-12 text-center text-text-secondary">{t('common.no_data')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
                  <tr>
                    <th className="px-4 py-2 text-start">{t('erp.branch.name')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.branch.name_ar')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.branch.address')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.branch.phone')}</th>
                    <th className="px-4 py-2 text-start">{t('erp.branch.main')}</th>
                    <th className="px-4 py-2 text-start">{t('common.status')}</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {branches.map((b) => (
                    <tr key={b.id} className="border-t border-border hover:bg-bg-secondary/40">
                      <td className="px-4 py-2 font-medium">
                        {language === 'ar' ? b.name_ar || b.name : b.name}
                      </td>
                      <td className="px-4 py-2 text-text-secondary" dir="rtl">
                        {b.name_ar}
                      </td>
                      <td className="px-4 py-2 text-text-secondary">{b.address ?? '—'}</td>
                      <td className="px-4 py-2 text-text-secondary">{b.phone ?? '—'}</td>
                      <td className="px-4 py-2">
                        {b.is_main ? (
                          <Badge tone="warning" className="gap-1">
                            <Star className="h-3 w-3 fill-current" />
                            {t('erp.branch.main')}
                          </Badge>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMainMutation.mutate(b.id)}
                            loading={setMainMutation.isPending && setMainMutation.variables === b.id}
                          >
                            {t('erp.branch.set_main')}
                          </Button>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        <Badge tone={b.is_active ? 'success' : 'neutral'}>
                          {b.is_active ? t('common.active') : t('common.inactive')}
                        </Badge>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditing(b)}
                            icon={<Pencil className="h-3.5 w-3.5" />}
                            aria-label={t('common.edit')}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setToDelete(b)}
                            disabled={b.is_main}
                            title={b.is_main ? t('erp.branch.cannot_delete_main') : undefined}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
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
        </CardBody>
      </Card>

      <BranchFormModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setFormErrors(null);
        }}
        onSubmit={(p) => createMutation.mutateAsync(p).then(() => undefined)}
        submitting={createMutation.isPending}
        errors={formErrors}
      />

      <BranchFormModal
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
        title={t('erp.branch.delete_confirm_title')}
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
          {t('erp.branch.delete_confirm_body', { name: toDelete?.name ?? '' })}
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
