import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Badge, Card, CardBody, CardHeader, CenteredSpinner, DataTable, type DataTableColumn } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { useLanguage } from '../../../contexts/LanguageContext';
import { customerApi, salesInvoiceApi, quotationApi, salesOrderApi } from '../api';
import type { SalesInvoice, SalesOrder, Quotation } from '../types';

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const CustomerDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const customer = useQuery({ queryKey: ['customer', id], queryFn: () => customerApi.show(id!), enabled: !!id });
  const quotations = useQuery({ queryKey: ['customer-quotations', id], queryFn: () => quotationApi.list({ customer_id: id }), enabled: !!id });
  const orders = useQuery({ queryKey: ['customer-orders', id], queryFn: () => salesOrderApi.list({ customer_id: id }), enabled: !!id });
  const invoices = useQuery({ queryKey: ['customer-invoices', id], queryFn: () => salesInvoiceApi.list({ customer_id: id }), enabled: !!id });

  if (customer.isLoading) return <CenteredSpinner />;
  if (!customer.data) return null;
  const c = customer.data;

  const qCols: DataTableColumn<Quotation>[] = [
    { key: 'quotation_number', header: t('erp.quotation.list.number'),
      render: (r) => <a href={`/sales/quotations/${r.id}`} className="text-accent-primary hover:underline">{r.quotation_number}</a> },
    { key: 'quotation_date', header: t('erp.quotation.list.date'), render: (r) => r.quotation_date?.slice(0, 10) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone="neutral">{t(`erp.quotation.status.${r.status}`)}</Badge> },
    { key: 'grand_total', header: t('erp.detail.grand_total'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.grand_total)) },
  ];

  const oCols: DataTableColumn<SalesOrder>[] = [
    { key: 'order_number', header: t('erp.so.list.number'),
      render: (r) => <a href={`/sales/orders/${r.id}`} className="text-accent-primary hover:underline">{r.order_number}</a> },
    { key: 'order_date', header: t('erp.so.list.date'), render: (r) => r.order_date?.slice(0, 10) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone="neutral">{t(`erp.so.status.${r.status}`)}</Badge> },
    { key: 'grand_total', header: t('erp.detail.grand_total'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.grand_total)) },
  ];

  const iCols: DataTableColumn<SalesInvoice>[] = [
    { key: 'invoice_number', header: t('erp.si.list.number'),
      render: (r) => <a href={`/sales/invoices/${r.id}`} className="text-accent-primary hover:underline">{r.invoice_number}</a> },
    { key: 'invoice_date', header: t('erp.si.list.date'), render: (r) => r.invoice_date?.slice(0, 10) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone="neutral">{t(`erp.si.status.${r.status}`)}</Badge> },
    { key: 'grand_total', header: t('erp.detail.grand_total'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.grand_total)) },
    { key: 'amount_due', header: t('erp.detail.amount_due'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.amount_due)) },
  ];

  return (
    <DocumentView
      title={t('erp.nav.customers')}
      number={language === 'ar' ? c.name_ar : c.name}
      statusBadge={<Badge tone={c.is_active ? 'success' : 'neutral'}>
        {t(c.is_active ? 'common.active' : 'common.inactive')}
      </Badge>}
      backTo="/sales/customers"
      headerFields={[
        { label: t('erp.customer.form.name'), value: c.name },
        { label: t('erp.customer.form.name_ar'), value: c.name_ar },
        { label: t('erp.customer.form.email'), value: c.email ?? '—' },
        { label: t('erp.customer.form.phone'), value: c.phone ?? '—' },
        { label: t('erp.customer.form.tax_number'), value: c.tax_number ?? '—' },
        { label: t('erp.customer.form.payment_terms'), value: t(`erp.payment_terms.${c.payment_terms}`, { defaultValue: c.payment_terms }) },
        { label: t('erp.customer.form.credit_limit'), value: c.credit_limit != null ? fmt(Number(c.credit_limit)) : '—' },
        { label: t('erp.customer.form.address'),
          value: language === 'ar' ? (c.address_ar ?? c.address ?? '—') : (c.address ?? '—') },
      ]}
      extra={
        <>
          <Card>
            <CardHeader><div className="font-semibold">{t('erp.nav.quotations')}</div></CardHeader>
            <CardBody className="p-0">
              <DataTable columns={qCols} rows={quotations.data?.data ?? []} rowKey={(r) => r.id}
                loading={quotations.isLoading} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader><div className="font-semibold">{t('erp.nav.sales_orders')}</div></CardHeader>
            <CardBody className="p-0">
              <DataTable columns={oCols} rows={orders.data?.data ?? []} rowKey={(r) => r.id}
                loading={orders.isLoading} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader><div className="font-semibold">{t('erp.nav.sales_invoices')}</div></CardHeader>
            <CardBody className="p-0">
              <DataTable columns={iCols} rows={invoices.data?.data ?? []} rowKey={(r) => r.id}
                loading={invoices.isLoading} />
            </CardBody>
          </Card>
        </>
      }
    />
  );
};
