import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Send, Wallet } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateInput, DateRangeFilter,
  Input, Modal, SearchSelect, Select, Tabs, Textarea, useToast,
  type DataTableColumn, type DateRange,
} from '../../../components/ui';
import { saasApi, type SaasBillingInvoice, type SaasBillingPayment, type StoreSaasInvoicePayload, type StoreSaasPaymentPayload } from '../api';
import { useLanguage } from '../../../contexts/LanguageContext';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Tab = 'invoices' | 'payments';

export const BillingPage = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('invoices');

  const tabs = [
    { value: 'invoices' as const, label: t('saas.billing.tab_invoices') },
    { value: 'payments' as const, label: t('saas.billing.tab_payments') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('saas.nav.billing')}</h1>
      <Card>
        <div className="border-b border-border">
          <Tabs<Tab> tabs={tabs} value={tab} onChange={setTab} />
        </div>
        <CardBody className="p-0">
          {tab === 'invoices' ? <InvoicesTab /> : <PaymentsTab />}
        </CardBody>
      </Card>
    </div>
  );
};

const InvoicesTab = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });
  const [open, setOpen] = useState(false);
  const [payOpen, setPayOpen] = useState<SaasBillingInvoice | null>(null);

  const q = useQuery({
    queryKey: ['saas-invoices', filters],
    queryFn: () => saasApi.billing.listInvoices(filters),
    placeholderData: (p) => p,
  });

  const send = useMutation({
    mutationFn: (id: string) => saasApi.billing.sendInvoice(id),
    onSuccess: async () => { toast.success(t('saas.billing.sent')); await qc.invalidateQueries({ queryKey: ['saas-invoices'] }); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Failed' })),
  });

  const columns: DataTableColumn<SaasBillingInvoice>[] = [
    { key: 'invoice_number', header: t('saas.billing.inv_number') },
    { key: 'company', header: t('saas.billing.company'),
      render: (r) => r.company ? (language === 'ar' ? r.company.name_ar || r.company.name : r.company.name) : '—' },
    { key: 'plan', header: t('saas.billing.plan'),
      render: (r) => <Badge tone="neutral">{t(`saas.plans.${r.plan}`, { defaultValue: r.plan })}</Badge> },
    { key: 'period', header: t('saas.billing.period'),
      render: (r) => `${r.period_start.slice(0,10)} → ${r.period_end.slice(0,10)}` },
    { key: 'issued_at', header: t('saas.billing.issued'), render: (r) => r.issued_at?.slice(0, 10) },
    { key: 'due_date', header: t('saas.billing.due_date'), render: (r) => r.due_date?.slice(0, 10) },
    { key: 'total', header: t('saas.billing.total'), align: 'end', numeric: true, render: (r) => fmt(Number(r.total)) },
    { key: 'amount_paid', header: t('saas.billing.paid'), align: 'end', numeric: true, render: (r) => fmt(Number(r.amount_paid)) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={statusTone(r.status)}>{t(`saas.billing.status.${r.status}`)}</Badge> },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <div className="min-w-[22rem]">
          <DateRangeFilter
            value={{ from: (filters.from_date as string) ?? null, to: (filters.to_date as string) ?? null }}
            onChange={(r: DateRange) => setFilters((f) => ({ ...f, from_date: r.from ?? undefined, to_date: r.to ?? undefined, page: 1 }))}
          />
        </div>
        <Select value={(filters.status as string) ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
          <option value="">{t('saas.billing.any_status')}</option>
          <option value="draft">{t('saas.billing.status.draft')}</option>
          <option value="sent">{t('saas.billing.status.sent')}</option>
          <option value="paid">{t('saas.billing.status.paid')}</option>
          <option value="overdue">{t('saas.billing.status.overdue')}</option>
          <option value="cancelled">{t('saas.billing.status.cancelled')}</option>
        </Select>
        <Button className="ms-auto" icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          {t('saas.billing.new_invoice')}
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={q.data?.data ?? []}
        rowKey={(r) => r.id}
        loading={q.isLoading}
        pagination={q.data?.meta}
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
        exportFileName="saas-invoices"
        actions={(row) => (
          <>
            {row.status === 'draft' ? (
              <Button variant="ghost" size="sm" icon={<Send className="h-3.5 w-3.5" />}
                onClick={() => send.mutate(row.id)} aria-label={t('saas.billing.send')} title={t('saas.billing.send')} />
            ) : null}
            {['sent', 'overdue', 'draft'].includes(row.status) && Number(row.total) > Number(row.amount_paid) ? (
              <Button variant="ghost" size="sm" icon={<Wallet className="h-3.5 w-3.5" />}
                onClick={() => setPayOpen(row)} aria-label={t('saas.billing.record_payment')} title={t('saas.billing.record_payment')} />
            ) : null}
          </>
        )}
      />

      <InvoiceFormModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={async () => { setOpen(false); toast.success(t('common.saved', { defaultValue: 'Saved.' })); await qc.invalidateQueries({ queryKey: ['saas-invoices'] }); }}
      />
      <PaymentFormModal
        invoice={payOpen}
        onClose={() => setPayOpen(null)}
        onSaved={async () => {
          setPayOpen(null);
          toast.success(t('saas.billing.payment_recorded'));
          await qc.invalidateQueries({ queryKey: ['saas-invoices'] });
          await qc.invalidateQueries({ queryKey: ['saas-payments'] });
        }}
      />
    </>
  );
};

const statusTone = (s: SaasBillingInvoice['status']): 'neutral' | 'info' | 'success' | 'warning' | 'danger' => {
  switch (s) {
    case 'draft': return 'neutral';
    case 'sent': return 'info';
    case 'paid': return 'success';
    case 'overdue': return 'danger';
    case 'cancelled': return 'neutral';
  }
};

const InvoiceFormModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const companies = useQuery({
    queryKey: ['saas-companies-min'],
    queryFn: () => saasApi.companies.list({ per_page: 200 }),
    enabled: open,
  });
  const prices = useQuery({
    queryKey: ['saas-plan-prices'],
    queryFn: () => saasApi.billing.planPrices(),
    enabled: open,
  });

  const today = new Date().toISOString().slice(0, 10);
  const monthEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);

  const [form, setForm] = useState<StoreSaasInvoicePayload>({
    company_id: '', period_start: monthStart, period_end: monthEnd, plan: 'basic',
  });
  useEffect(() => {
    if (!open) return;
    setForm({ company_id: '', period_start: monthStart, period_end: monthEnd, plan: 'basic' });
  }, [open, monthStart, monthEnd]);

  const create = useMutation({
    mutationFn: (p: StoreSaasInvoicePayload) => saasApi.billing.createInvoice(p),
    onSuccess: () => onSaved(),
    onError: (e: unknown) => {
      const msg = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message : null;
      toast.error(msg ?? t('common.save_failed', { defaultValue: 'Save failed' }));
    },
  });

  const companyOptions = useMemo(
    () => (companies.data?.data ?? []).map((c) => ({
      value: c.id, label: c.name, keywords: c.name_ar,
      hint: c.subscription?.plan,
    })),
    [companies.data],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.company_id) return;
    create.mutate(form);
  };

  return (
    <Modal open={open} onClose={onClose} size="md" title={t('saas.billing.new_invoice')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="saas-inv-form" loading={create.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="saas-inv-form" onSubmit={submit} className="space-y-3">
        <SearchSelect
          label={t('saas.billing.company')}
          value={form.company_id || null}
          onChange={(v) => setForm({ ...form, company_id: v ?? '' })}
          options={companyOptions}
          required
        />
        <Select label={t('saas.billing.plan')} value={form.plan ?? 'basic'}
          onChange={(e) => setForm({ ...form, plan: e.target.value })}>
          {Object.keys(prices.data ?? {}).map((p) => (
            <option key={p} value={p}>
              {t(`saas.plans.${p}`, { defaultValue: p })} — {fmt(prices.data?.[p] ?? 0)}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <DateInput label={t('saas.billing.period_start')} value={form.period_start}
            onChange={(e) => setForm({ ...form, period_start: e.target.value })} required />
          <DateInput label={t('saas.billing.period_end')} value={form.period_end}
            onChange={(e) => setForm({ ...form, period_end: e.target.value })} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DateInput label={t('saas.billing.issued_on')} value={form.issued_at ?? today}
            onChange={(e) => setForm({ ...form, issued_at: e.target.value })} />
          <DateInput label={t('saas.billing.due_date')} value={form.due_date ?? ''}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label={t('saas.billing.amount_override')} type="number" step="0.01" min={0}
            value={form.amount ?? ''} onChange={(e) => setForm({ ...form, amount: e.target.value ? Number(e.target.value) : undefined })} />
          <Input label={t('saas.billing.tax')} type="number" step="0.01" min={0}
            value={form.tax ?? 0} onChange={(e) => setForm({ ...form, tax: Number(e.target.value || 0) })} />
        </div>
        <Textarea label={t('saas.billing.notes')} value={form.notes ?? ''}
          onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </form>
    </Modal>
  );
};

const PaymentFormModal = ({
  invoice, onClose, onSaved,
}: { invoice: SaasBillingInvoice | null; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [form, setForm] = useState<StoreSaasPaymentPayload>({
    saas_invoice_id: '', amount: 0, payment_method: 'bank_transfer',
    payment_date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    if (!invoice) return;
    const due = Math.max(0, Number(invoice.total) - Number(invoice.amount_paid));
    setForm({
      saas_invoice_id: invoice.id, amount: due, payment_method: 'bank_transfer',
      payment_date: new Date().toISOString().slice(0, 10),
    });
  }, [invoice]);

  const record = useMutation({
    mutationFn: (p: StoreSaasPaymentPayload) => saasApi.billing.recordPayment(p),
    onSuccess: () => onSaved(),
    onError: (e: unknown) => {
      const msg = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message : null;
      toast.error(msg ?? t('saas.billing.payment_failed'));
    },
  });

  const submit = (e: FormEvent) => { e.preventDefault(); if (form.amount > 0) record.mutate(form); };
  const due = invoice ? Math.max(0, Number(invoice.total) - Number(invoice.amount_paid)) : 0;

  return (
    <Modal open={!!invoice} onClose={onClose} size="sm"
      title={t('saas.billing.record_payment')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="saas-pay-form" loading={record.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="saas-pay-form" onSubmit={submit} className="space-y-3">
        <div className="rounded-md border border-border bg-bg-muted/20 px-3 py-2 text-sm">
          <div>{invoice?.invoice_number}</div>
          <div className="text-xs text-text-secondary">
            {t('saas.billing.total')}: <strong>{fmt(Number(invoice?.total ?? 0))}</strong> — {t('saas.billing.due')}: <strong>{fmt(due)}</strong>
          </div>
        </div>
        <Input label={t('saas.billing.amount')} type="number" step="0.01" min={0} max={due} required
          value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
        <DateInput label={t('saas.billing.payment_date')} value={form.payment_date ?? ''}
          onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
        <Select label={t('saas.billing.method')} value={form.payment_method ?? 'bank_transfer'}
          onChange={(e) => setForm({ ...form, payment_method: e.target.value as StoreSaasPaymentPayload['payment_method'] })}>
          <option value="bank_transfer">{t('saas.billing.method_bank')}</option>
          <option value="credit_card">{t('saas.billing.method_cc')}</option>
          <option value="cash">{t('saas.billing.method_cash')}</option>
          <option value="manual">{t('saas.billing.method_manual')}</option>
        </Select>
        <Input label={t('saas.billing.reference')} value={form.reference ?? ''}
          onChange={(e) => setForm({ ...form, reference: e.target.value })} />
      </form>
    </Modal>
  );
};

const PaymentsTab = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });

  const q = useQuery({
    queryKey: ['saas-payments', filters],
    queryFn: () => saasApi.billing.listPayments(filters),
    placeholderData: (p) => p,
  });

  const columns: DataTableColumn<SaasBillingPayment>[] = [
    { key: 'payment_date', header: t('saas.billing.payment_date'), render: (r) => r.payment_date?.slice(0, 10) },
    { key: 'invoice', header: t('saas.billing.inv_number'), render: (r) => r.invoice?.invoice_number ?? '—' },
    { key: 'company', header: t('saas.billing.company'),
      render: (r) => r.company ? (language === 'ar' ? r.company.name_ar || r.company.name : r.company.name) : '—' },
    { key: 'amount', header: t('saas.billing.amount'), align: 'end', numeric: true, render: (r) => fmt(Number(r.amount)) },
    { key: 'payment_method', header: t('saas.billing.method'),
      render: (r) => <Badge tone="neutral">{t(`saas.billing.method_${r.payment_method.replace('_', '')}`, { defaultValue: r.payment_method })}</Badge> },
    { key: 'reference', header: t('saas.billing.reference'), render: (r) => r.reference ?? '—' },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <div className="min-w-[22rem]">
          <DateRangeFilter
            value={{ from: (filters.from_date as string) ?? null, to: (filters.to_date as string) ?? null }}
            onChange={(r: DateRange) => setFilters((f) => ({ ...f, from_date: r.from ?? undefined, to_date: r.to ?? undefined, page: 1 }))}
          />
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={q.data?.data ?? []}
        rowKey={(r) => r.id}
        loading={q.isLoading}
        pagination={q.data?.meta}
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
        exportFileName="saas-payments"
      />
    </>
  );
};
