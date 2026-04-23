import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  CardBody,
  DataTable,
  Input,
  useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { bomApi } from '../api';
import { BomFormModal } from '../components/BomFormModal';
import type { Bom, StoreBomPayload } from '../types';

export const BomPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ search?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [searchDraft, setSearchDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['boms', filters],
    queryFn: () => bomApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['boms'] });

  const save = useMutation({
    mutationFn: (payload: StoreBomPayload) =>
      editingId ? bomApi.update(editingId, payload) : bomApi.create(payload),
    onSuccess: async () => { setOpen(false); setEditingId(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: (err: unknown) => toast.error(extractMessage(err) ?? t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const remove = useMutation({
    mutationFn: (id: string) => bomApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.bom.deleted')); await invalidate(); },
  });

  const applySearch = () => setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));

  const columns: DataTableColumn<Bom>[] = [
    { key: 'name', header: t('erp.bom.list.name'), render: (r) => language === 'ar' ? r.name_ar || r.name : r.name },
    { key: 'product', header: t('erp.bom.list.product'),
      render: (r) => r.product ? `${r.product.sku} · ${language === 'ar' ? r.product.name_ar || r.product.name : r.product.name}` : '—' },
    { key: 'quantity', header: t('erp.bom.list.quantity'), align: 'end', numeric: true, render: (r) => r.quantity.toFixed(2) },
    { key: 'lines_count', header: t('erp.bom.list.components'), align: 'end', numeric: true,
      render: (r) => r.lines_count ?? r.lines?.length ?? 0 },
    { key: 'is_active', header: t('common.status'),
      render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? t('common.active') : t('common.inactive')}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.bom')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditingId(null); setOpen(true); }}>
          {t('erp.bom.add')}
        </Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Input placeholder={t('erp.bom.list.search_placeholder')} value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)}
              className="max-w-sm" />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>{t('common.search')}</Button>
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            rowKey={(r) => r.id}
            loading={query.isLoading}
            pagination={query.data?.meta}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
            exportFileName="bom"
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditingId(row.id); setOpen(true); }} aria-label={t('common.edit')} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.bom.confirm_delete', { name: row.name }))) remove.mutate(row.id); }}
                  aria-label={t('common.delete')} />
              </>
            )}
          />
        </CardBody>
      </Card>

      <BomFormModal
        open={open}
        initialId={editingId}
        onClose={() => { setOpen(false); setEditingId(null); }}
        onSubmit={(payload) => save.mutateAsync(payload)}
        submitting={save.isPending}
      />
    </div>
  );
};

const extractMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('response' in err)) return null;
  const r = (err as { response?: { data?: { message?: string } } }).response;
  return r?.data?.message ?? null;
};
