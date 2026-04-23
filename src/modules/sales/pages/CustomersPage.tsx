import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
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
  Modal,
  Select,
  Textarea,
  useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { customerApi } from '../api';
import type { Customer, PaymentTerms, StoreCustomerPayload } from '../types';
import { GeographyFields } from '../../geography/components/GeographyFields';
import { PhoneInput } from '../../geography/components/PhoneInput';

const PAYMENT_TERMS: PaymentTerms[] = ['immediate', 'net_15', 'net_30', 'net_60', 'net_90'];

export const CustomersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<{ search?: string; status?: string; page?: number; per_page?: number }>({ page: 1, per_page: 25 });
  const [searchDraft, setSearchDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  const query = useQuery({
    queryKey: ['customers', filters],
    queryFn: () => customerApi.list(filters),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['customers'] });

  const save = useMutation({
    mutationFn: (payload: StoreCustomerPayload) =>
      editing ? customerApi.update(editing.id, payload) : customerApi.create(payload),
    onSuccess: async () => { setOpen(false); setEditing(null); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await invalidate(); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const remove = useMutation({
    mutationFn: (id: string) => customerApi.deactivate(id),
    onSuccess: async () => { toast.success(t('erp.customers.deactivated')); await invalidate(); },
  });

  const applySearch = () => setFilters((f) => ({ ...f, search: searchDraft || undefined, page: 1 }));

  const columns: DataTableColumn<Customer>[] = [
    { key: 'name', header: t('erp.customers.list.name'),
      render: (r) => <Link to={`/sales/customers/${r.id}`} className="text-accent-primary hover:underline">
        {language === 'ar' ? r.name_ar || r.name : r.name}
      </Link> },
    { key: 'email', header: t('erp.customers.list.email'), render: (r) => r.email ?? '—' },
    { key: 'phone', header: t('erp.customers.list.phone'), render: (r) => r.phone ?? '—' },
    { key: 'payment_terms', header: t('erp.customers.list.payment_terms'),
      render: (r) => <Badge tone="neutral">{t(`erp.customers.terms.${r.payment_terms}`)}</Badge> },
    { key: 'credit_limit', header: t('erp.customers.list.credit_limit'), align: 'end', numeric: true,
      render: (r) => r.credit_limit !== null ? r.credit_limit.toFixed(2) : '—' },
    { key: 'is_active', header: t('common.status'),
      render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? t('common.active') : t('common.inactive')}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.customers')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<Upload className="h-4 w-4" />} onClick={() => setImportOpen(true)}>
            {t('common.import')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
            {t('erp.customers.add')}
          </Button>
        </div>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Input placeholder={t('erp.customers.list.search_placeholder')} value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)} className="max-w-sm" />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>
              {t('common.search')}
            </Button>
            <Select value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
              <option value="">{t('erp.customers.list.any_status')}</option>
              <option value="true">{t('common.active')}</option>
              <option value="false">{t('common.inactive')}</option>
            </Select>
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            rowKey={(r) => r.id}
            loading={query.isLoading}
            pagination={query.data?.meta}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
            exportFileName="customers"
            actions={(row) => (
              <>
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(row); setOpen(true); }} aria-label={t('common.edit')} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  disabled={!row.is_active}
                  onClick={() => { if (window.confirm(t('erp.customers.confirm_delete', { name: row.name }))) remove.mutate(row.id); }}
                  aria-label={t('common.delete')} />
              </>
            )}
          />
        </CardBody>
      </Card>

      <CustomerFormModal
        open={open}
        initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        module="customers"
        title={t('erp.customers.add')}
        onDone={invalidate}
      />
    </div>
  );
};

const CustomerFormModal = ({
  open, onClose, onSubmit, submitting, initial,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: StoreCustomerPayload) => Promise<void>;
  submitting?: boolean;
  initial?: Customer | null;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<StoreCustomerPayload>({
    name: '', name_ar: '', payment_terms: 'net_30',
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      name: initial?.name ?? '',
      name_ar: initial?.name_ar ?? '',
      email: initial?.email ?? null,
      phone: initial?.phone ?? null,
      address: initial?.address ?? null,
      address_ar: initial?.address_ar ?? null,
      country_id: initial?.country_id ?? null,
      city_id: initial?.city_id ?? null,
      district_id: initial?.district_id ?? null,
      tax_number: initial?.tax_number ?? null,
      payment_terms: initial?.payment_terms ?? 'net_30',
      contact_person: initial?.contact_person ?? null,
      contact_person_ar: initial?.contact_person_ar ?? null,
      credit_limit: initial?.credit_limit ?? null,
      notes: initial?.notes ?? null,
      notes_ar: initial?.notes_ar ?? null,
    });
  }, [open, initial]);

  const set = <K extends keyof StoreCustomerPayload>(key: K, value: StoreCustomerPayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      email: form.email || null,
      phone: form.phone || null,
      address: form.address || null,
      address_ar: form.address_ar || null,
      tax_number: form.tax_number || null,
      contact_person: form.contact_person || null,
      contact_person_ar: form.contact_person_ar || null,
      credit_limit: form.credit_limit ?? null,
      notes: form.notes || null,
      notes_ar: form.notes_ar || null,
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={initial ? t('erp.customers.edit') : t('erp.customers.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="customer-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('erp.customers.form.name')} required value={form.name} onChange={(e) => set('name', e.target.value)} />
          <Input label={t('erp.customers.form.name_ar')} required value={form.name_ar} onChange={(e) => set('name_ar', e.target.value)} dir="rtl" />
          <Input label={t('erp.customers.form.email')} type="email" value={form.email ?? ''} onChange={(e) => set('email', e.target.value || null)} />
          <PhoneInput
            label={t('erp.customers.form.phone')}
            value={form.phone ?? null}
            onChange={(e164) => set('phone', e164)}
            countryId={form.country_id ?? null}
            onCountryChange={(id) => set('country_id', id)}
          />
          <Input label={t('erp.customers.form.tax_number')} value={form.tax_number ?? ''} onChange={(e) => set('tax_number', e.target.value || null)} />
          <Select label={t('erp.customers.form.payment_terms')} value={form.payment_terms ?? 'net_30'}
            onChange={(e) => set('payment_terms', e.target.value as PaymentTerms)}>
            {PAYMENT_TERMS.map((p) => (<option key={p} value={p}>{t(`erp.customers.terms.${p}`)}</option>))}
          </Select>
          <Input label={t('erp.customers.form.credit_limit')} type="number" step="0.01" min={0}
            value={form.credit_limit ?? ''}
            onChange={(e) => set('credit_limit', e.target.value ? Number(e.target.value) : null)} />
          <Input label={t('erp.customers.form.contact_person')} value={form.contact_person ?? ''} onChange={(e) => set('contact_person', e.target.value || null)} />
        </div>

        <GeographyFields
          value={{
            country_id: form.country_id ?? null,
            city_id: form.city_id ?? null,
            district_id: form.district_id ?? null,
          }}
          onChange={(next) => setForm((prev) => ({ ...prev, ...next }))}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Textarea label={t('erp.customers.form.address')} value={form.address ?? ''} onChange={(e) => set('address', e.target.value || null)} />
          <Textarea label={t('erp.customers.form.address_ar')} value={form.address_ar ?? ''} onChange={(e) => set('address_ar', e.target.value || null)} dir="rtl" />
        </div>
      </form>
    </Modal>
  );
};
