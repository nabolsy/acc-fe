import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';

import { ImportModal } from '../../../components/ImportModal';

import {
  Badge,
  Button,
  Card,
  CardBody,
  DataTable,
  Input,
  Select,
  useToast,
  type DataTableColumn,
  type DataTableSort,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { categoryApi, productApi } from '../api';
import { ProductFormModal } from '../components/ProductFormModal';
import type {
  Product,
  ProductFilters,
  ProductType,
  StoreProductPayload,
  UpdateProductPayload,
} from '../types';

export const ProductsListPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<ProductFilters>({ page: 1, per_page: 25 });
  const [searchDraft, setSearchDraft] = useState('');
  const [sort, setSort] = useState<DataTableSort | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string> | null>(null);

  const query = useQuery({
    queryKey: ['products', filters, sort],
    queryFn: () =>
      productApi.list({
        ...filters,
        sort: sort ? `${sort.direction === 'desc' ? '-' : ''}${sort.column}` : undefined,
      }),
    placeholderData: (prev) => prev,
  });
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: categoryApi.list });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['products'] });

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StoreProductPayload | UpdateProductPayload }) =>
      id
        ? productApi.update(id, payload as UpdateProductPayload)
        : productApi.create(payload as StoreProductPayload),
    onSuccess: async () => {
      setFormOpen(false);
      setEditing(null);
      setFormErrors(null);
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      await invalidate();
    },
    onError: (err: unknown) => {
      setFormErrors(extractValidationErrors(err));
      toast.error(t('common.save_failed', { defaultValue: 'Save failed.' }));
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => productApi.deactivate(id),
    onSuccess: async () => { toast.success(t('erp.products.deactivated')); await invalidate(); },
    onError: () => toast.error(t('common.delete_failed', { defaultValue: 'Delete failed.' })),
  });

  const applySearch = () => setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'sku',
      header: t('erp.products.list.sku'),
      sortable: true,
    },
    {
      key: 'name',
      header: t('erp.products.list.name'),
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium">{language === 'ar' ? r.name_ar || r.name : r.name}</div>
          {r.category ? (
            <div className="mt-0.5">
              <Badge tone="neutral">
                <span
                  className="me-1 inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: r.category.color }}
                />
                {language === 'ar' ? r.category.name_ar || r.category.name : r.category.name}
              </Badge>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'type',
      header: t('erp.products.list.type'),
      render: (r) => <Badge tone={r.type === 'service' ? 'info' : 'neutral'}>{t(`erp.products.form.types.${r.type}`)}</Badge>,
    },
    {
      key: 'unit',
      header: t('erp.products.list.unit'),
      render: (r) => r.unit_of_measure?.abbreviation ?? '—',
    },
    {
      key: 'purchase_price',
      header: t('erp.products.list.purchase_price'),
      sortable: true,
      align: 'end',
      numeric: true,
      render: (r) => r.purchase_price.toFixed(2),
    },
    {
      key: 'sale_price',
      header: t('erp.products.list.sale_price'),
      sortable: true,
      align: 'end',
      numeric: true,
      render: (r) => r.sale_price.toFixed(2),
    },
    {
      key: 'is_active',
      header: t('common.status'),
      render: (r) => (
        <Badge tone={r.is_active ? 'success' : 'neutral'}>
          {r.is_active ? t('common.active') : t('common.inactive')}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.items')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<Upload className="h-4 w-4" />} onClick={() => setImportOpen(true)}>
            {t('common.import')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setFormOpen(true); }}>
            {t('erp.products.add')}
          </Button>
        </div>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Input
              placeholder={t('erp.products.list.search_placeholder')}
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)}
              className="max-w-md"
            />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>
              {t('common.search')}
            </Button>

            <Select
              value={filters.category_id ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, category_id: e.target.value || '', page: 1 }))}
              aria-label={t('erp.products.form.category')}
            >
              <option value="">{t('erp.products.list.any_category')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>

            <Select
              value={filters.type ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, type: (e.target.value as ProductType) || '', page: 1 }))}
              aria-label={t('erp.products.form.type')}
            >
              <option value="">{t('erp.products.list.any_type')}</option>
              <option value="storable">{t('erp.products.form.types.storable')}</option>
              <option value="consumable">{t('erp.products.form.types.consumable')}</option>
              <option value="service">{t('erp.products.form.types.service')}</option>
            </Select>

            <Select
              value={filters.status ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as 'true' | 'false') || '', page: 1 }))}
              aria-label={t('common.status')}
            >
              <option value="">{t('erp.products.list.any_status')}</option>
              <option value="true">{t('common.active')}</option>
              <option value="false">{t('common.inactive')}</option>
            </Select>
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            rowKey={(r) => r.id}
            loading={query.isLoading}
            sort={sort}
            onSortChange={setSort}
            pagination={query.data?.meta}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
            exportFileName="products"
            actions={(row) => (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(row); setFormOpen(true); }}
                  aria-label={t('common.edit')}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  disabled={!row.is_active}
                  onClick={() => {
                    if (window.confirm(t('erp.products.confirm_delete', { name: row.name }))) {
                      remove.mutate(row.id);
                    }
                  }}
                  aria-label={t('common.delete')}
                />
              </>
            )}
          />
        </CardBody>
      </Card>

      <ProductFormModal
        open={formOpen}
        initial={editing}
        onClose={() => { setFormOpen(false); setEditing(null); setFormErrors(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editing?.id, payload })}
        submitting={save.isPending}
        errors={formErrors}
      />
      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        module="products"
        title={t('erp.products.add')}
        onDone={invalidate}
      />
    </div>
  );
};

const extractValidationErrors = (error: unknown): Record<string, string> | null => {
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
