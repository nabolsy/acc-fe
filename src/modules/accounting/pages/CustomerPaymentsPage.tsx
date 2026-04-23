import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateRangeFilter, useToast,
  type DataTableColumn, type DateRange,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { PaymentFormModal } from '../components/PaymentFormModal';
import { customerPaymentApi } from '../api';
import type { CustomerPayment } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const CustomerPaymentsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });
  const [open, setOpen] = useState(false);

  const q = useQuery({
    queryKey: ['customer-payments', filters],
    queryFn: () => customerPaymentApi.list(filters),
    placeholderData: (p) => p,
  });

  const columns: DataTableColumn<CustomerPayment>[] = [
    { key: 'payment_number', header: t('erp.cp.list.number') },
    { key: 'customer', header: t('erp.cp.list.customer'),
      render: (r) => r.customer ? (language === 'ar' ? r.customer.name_ar || r.customer.name : r.customer.name) : '—' },
    { key: 'payment_date', header: t('erp.cp.list.date'), render: (r) => r.payment_date?.slice(0, 10) },
    { key: 'amount', header: t('erp.cp.list.amount'), align: 'end', numeric: true, render: (r) => fmt(Number(r.amount)) },
    { key: 'payment_method', header: t('erp.cp.list.method'),
      render: (r) => <Badge tone="neutral">{t(`erp.payment.method.${r.payment_method}`)}</Badge> },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={r.status === 'completed' ? 'success' : 'warning'}>{t(`erp.payment.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.customer_payments')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('erp.cp.add')}</Button>
      </div>

      <Card><CardBody className="p-0">
        <div className="flex gap-2 border-b border-border px-4 py-3">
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
          exportFileName="customer-payments"
        />
      </CardBody></Card>

      <PaymentFormModal
        kind="customer"
        open={open}
        onClose={() => setOpen(false)}
        onSaved={async () => {
          setOpen(false);
          toast.success(t('erp.cp.saved'));
          await qc.invalidateQueries({ queryKey: ['customer-payments'] });
          await qc.invalidateQueries({ queryKey: ['bank-accounts'] });
        }}
      />
    </div>
  );
};
