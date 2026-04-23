import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Modal,
  Select,
  Tabs,
  useToast,
  DataTable,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { categoryApi, taxApi, unitApi } from '../api';
import type {
  ProductCategory,
  StoreCategoryPayload,
  StoreTaxPayload,
  StoreUnitPayload,
  Tax,
  UnitCategory,
  UnitOfMeasure,
} from '../types';

type TabValue = 'categories' | 'taxes' | 'units';

export const SystemSetupPage = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabValue>('categories');

  const tabs = [
    { value: 'categories' as const, label: t('erp.products.setup.tabs.categories') },
    { value: 'taxes' as const, label: t('erp.products.setup.tabs.taxes') },
    { value: 'units' as const, label: t('erp.products.setup.tabs.units') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.products_setup')}</h1>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'categories' ? <CategoriesPane /> : null}
      {tab === 'taxes' ? <TaxesPane /> : null}
      {tab === 'units' ? <UnitsPane /> : null}
    </div>
  );
};

// ----------------------------------------------------------------------------
// Categories
// ----------------------------------------------------------------------------

const CategoriesPane = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['categories'], queryFn: categoryApi.list });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductCategory | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['categories'] });

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StoreCategoryPayload }) =>
      id ? categoryApi.update(id, payload) : categoryApi.create(payload),
    onSuccess: async () => {
      setOpen(false);
      setEditing(null);
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      await invalidate();
    },
    onError: () => toast.error(t('erp.products.setup.category_save_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => categoryApi.delete(id),
    onSuccess: async () => {
      toast.success(t('erp.products.setup.category_deleted'));
      await invalidate();
    },
    onError: () => toast.error(t('erp.products.setup.delete_failed')),
  });

  const columns: DataTableColumn<ProductCategory>[] = [
    {
      key: 'name',
      header: t('erp.products.setup.name'),
      render: (r) => (language === 'ar' ? r.name_ar || r.name : r.name),
    },
    {
      key: 'color',
      header: t('erp.products.setup.color'),
      render: (r) => (
        <span className="inline-flex items-center gap-2">
          <span
            className="inline-block h-4 w-4 rounded-full border border-border"
            style={{ backgroundColor: r.color }}
          />
          <span className="text-xs text-text-secondary">{r.color}</span>
        </span>
      ),
    },
    {
      key: 'is_active',
      header: t('common.status'),
      render: (r) => (r.is_active ? t('common.active') : t('common.inactive')),
    },
  ];

  return (
    <Card>
      <CardHeader
        title={t('erp.products.setup.categories')}
        action={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
            {t('common.add')}
          </Button>
        }
      />
      <CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={data}
          rowKey={(r) => r.id}
          loading={isLoading}
          actions={(row) => (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => { setEditing(row); setOpen(true); }}
                aria-label={t('common.edit')}
              />
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (window.confirm(t('erp.products.setup.confirm_delete', { name: row.name }))) {
                    remove.mutate(row.id);
                  }
                }}
                aria-label={t('common.delete')}
              />
            </>
          )}
        />
      </CardBody>

      <CategoryForm
        open={open}
        initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editing?.id, payload })}
        submitting={save.isPending}
      />
    </Card>
  );
};

const CategoryForm = ({
  open, onClose, onSubmit, submitting, initial,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreCategoryPayload) => Promise<unknown>;
  submitting?: boolean;
  initial?: ProductCategory | null;
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [color, setColor] = useState('#10B981');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setNameAr(initial?.name_ar ?? '');
    setColor(initial?.color ?? '#10B981');
  }, [open, initial]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ name, name_ar: nameAr, color });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={initial ? t('common.edit') : t('common.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="category-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} className="space-y-3">
        <Input label={t('erp.products.setup.name')} required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label={t('erp.products.setup.name_ar')} required value={nameAr} onChange={(e) => setNameAr(e.target.value)} dir="rtl" />
        <Input
          label={t('erp.products.setup.color')}
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-10 w-16 p-1"
        />
      </form>
    </Modal>
  );
};

// ----------------------------------------------------------------------------
// Taxes
// ----------------------------------------------------------------------------

const TaxesPane = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['taxes'], queryFn: taxApi.list });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Tax | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['taxes'] });

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StoreTaxPayload }) =>
      id ? taxApi.update(id, payload) : taxApi.create(payload),
    onSuccess: async () => {
      setOpen(false);
      setEditing(null);
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      await invalidate();
    },
    onError: () => toast.error(t('erp.products.setup.save_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => taxApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.products.setup.deleted')); await invalidate(); },
    onError: () => toast.error(t('erp.products.setup.delete_failed')),
  });

  const columns: DataTableColumn<Tax>[] = [
    {
      key: 'name',
      header: t('erp.products.setup.name'),
      render: (r) => (language === 'ar' ? r.name_ar || r.name : r.name),
    },
    { key: 'rate', header: t('erp.products.setup.rate'), align: 'end', numeric: true, render: (r) => `${r.rate.toFixed(2)}%` },
    { key: 'type', header: t('erp.products.setup.type'), render: (r) => t(`erp.products.setup.types.${r.type}`) },
    {
      key: 'is_active',
      header: t('common.status'),
      render: (r) => (r.is_active ? t('common.active') : t('common.inactive')),
    },
  ];

  return (
    <Card>
      <CardHeader
        title={t('erp.products.setup.taxes')}
        action={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
            {t('common.add')}
          </Button>
        }
      />
      <CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={data}
          rowKey={(r) => r.id}
          loading={isLoading}
          actions={(row) => (
            <>
              <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => { setEditing(row); setOpen(true); }} aria-label={t('common.edit')} />
              <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => { if (window.confirm(t('erp.products.setup.confirm_delete', { name: row.name }))) remove.mutate(row.id); }}
                aria-label={t('common.delete')} />
            </>
          )}
        />
      </CardBody>

      <TaxForm open={open} initial={editing} onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editing?.id, payload })}
        submitting={save.isPending} />
    </Card>
  );
};

const TaxForm = ({
  open, onClose, onSubmit, submitting, initial,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreTaxPayload) => Promise<unknown>;
  submitting?: boolean;
  initial?: Tax | null;
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [rate, setRate] = useState<number>(0);
  const [type, setType] = useState<Tax['type']>('exclusive');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setNameAr(initial?.name_ar ?? '');
    setRate(initial?.rate ?? 0);
    setType(initial?.type ?? 'exclusive');
  }, [open, initial]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ name, name_ar: nameAr, rate, type });
  };

  return (
    <Modal open={open} onClose={onClose} size="sm" title={initial ? t('common.edit') : t('common.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="tax-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="tax-form" onSubmit={submit} className="space-y-3">
        <Input label={t('erp.products.setup.name')} required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label={t('erp.products.setup.name_ar')} required value={nameAr} onChange={(e) => setNameAr(e.target.value)} dir="rtl" />
        <Input label={t('erp.products.setup.rate')} type="number" step="0.01" min={0} max={100} required
          value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        <Select label={t('erp.products.setup.type')} required value={type}
          onChange={(e) => setType(e.target.value as Tax['type'])}>
          <option value="exclusive">{t('erp.products.setup.types.exclusive')}</option>
          <option value="inclusive">{t('erp.products.setup.types.inclusive')}</option>
        </Select>
      </form>
    </Modal>
  );
};

// ----------------------------------------------------------------------------
// Units of Measure
// ----------------------------------------------------------------------------

const UNIT_CATEGORIES: UnitCategory[] = ['weight', 'volume', 'length', 'quantity', 'time'];

const UnitsPane = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['units'], queryFn: unitApi.list });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UnitOfMeasure | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['units'] });

  const save = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: StoreUnitPayload }) =>
      id ? unitApi.update(id, payload) : unitApi.create(payload),
    onSuccess: async () => { setOpen(false); setEditing(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: () => toast.error(t('erp.products.setup.save_failed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => unitApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.products.setup.deleted')); await invalidate(); },
    onError: () => toast.error(t('erp.products.setup.delete_failed')),
  });

  const columns: DataTableColumn<UnitOfMeasure>[] = [
    { key: 'name', header: t('erp.products.setup.name'), render: (r) => language === 'ar' ? r.name_ar || r.name : r.name },
    { key: 'abbreviation', header: t('erp.products.setup.abbreviation') },
    { key: 'category', header: t('erp.products.setup.category'), render: (r) => t(`erp.products.setup.unit_categories.${r.category}`) },
    {
      key: 'is_active',
      header: t('common.status'),
      render: (r) => (r.is_active ? t('common.active') : t('common.inactive')),
    },
  ];

  return (
    <Card>
      <CardHeader
        title={t('erp.products.setup.units')}
        action={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
            {t('common.add')}
          </Button>
        }
      />
      <CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={data}
          rowKey={(r) => r.id}
          loading={isLoading}
          actions={(row) => (
            <>
              <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => { setEditing(row); setOpen(true); }} aria-label={t('common.edit')} />
              <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => { if (window.confirm(t('erp.products.setup.confirm_delete', { name: row.name }))) remove.mutate(row.id); }}
                aria-label={t('common.delete')} />
            </>
          )}
        />
      </CardBody>

      <UnitForm open={open} initial={editing} onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(payload) => save.mutateAsync({ id: editing?.id, payload })}
        submitting={save.isPending} />
    </Card>
  );
};

const UnitForm = ({
  open, onClose, onSubmit, submitting, initial,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreUnitPayload) => Promise<unknown>;
  submitting?: boolean;
  initial?: UnitOfMeasure | null;
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [abbreviation, setAbbreviation] = useState('');
  const [category, setCategory] = useState<UnitCategory>('quantity');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setNameAr(initial?.name_ar ?? '');
    setAbbreviation(initial?.abbreviation ?? '');
    setCategory(initial?.category ?? 'quantity');
  }, [open, initial]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ name, name_ar: nameAr, abbreviation, category });
  };

  return (
    <Modal open={open} onClose={onClose} size="sm" title={initial ? t('common.edit') : t('common.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="unit-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="unit-form" onSubmit={submit} className="space-y-3">
        <Input label={t('erp.products.setup.name')} required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label={t('erp.products.setup.name_ar')} required value={nameAr} onChange={(e) => setNameAr(e.target.value)} dir="rtl" />
        <Input label={t('erp.products.setup.abbreviation')} required maxLength={16}
          value={abbreviation} onChange={(e) => setAbbreviation(e.target.value)} />
        <Select label={t('erp.products.setup.category')} required value={category}
          onChange={(e) => setCategory(e.target.value as UnitCategory)}>
          {UNIT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{t(`erp.products.setup.unit_categories.${c}`)}</option>
          ))}
        </Select>
      </form>
    </Modal>
  );
};
