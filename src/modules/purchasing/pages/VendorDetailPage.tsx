import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Badge, Card, CardBody, CardHeader, CenteredSpinner, DataTable, type DataTableColumn } from '../../../components/ui';
import { DocumentView } from '../../../components/DocumentView';
import { useLanguage } from '../../../contexts/LanguageContext';
import { vendorApi, purchaseOrderApi, purchaseInvoiceApi } from '../api';
import type { PurchaseOrder, PurchaseInvoice } from '../types';

const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const VendorDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const vendor = useQuery({ queryKey: ['vendor', id], queryFn: () => vendorApi.show(id!), enabled: !!id });
  const orders = useQuery({ queryKey: ['vendor-orders', id], queryFn: () => purchaseOrderApi.list({ vendor_id: id }), enabled: !!id });
  const invoices = useQuery({ queryKey: ['vendor-invoices', id], queryFn: () => purchaseInvoiceApi.list({ vendor_id: id }), enabled: !!id });

  if (vendor.isLoading) return <CenteredSpinner />;
  if (!vendor.data) return null;
  const v = vendor.data;

  const oCols: DataTableColumn<PurchaseOrder>[] = [
    { key: 'po_number', header: t('erp.po.list.number'),
      render: (r) => <a href={`/purchasing/orders/${r.id}`} className="text-accent-primary hover:underline">{r.po_number}</a> },
    { key: 'order_date', header: t('erp.po.list.date'), render: (r) => r.order_date?.slice(0, 10) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone="neutral">{t(`erp.po.status.${r.status}`)}</Badge> },
    { key: 'grand_total', header: t('erp.detail.grand_total'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.grand_total)) },
  ];

  const iCols: DataTableColumn<PurchaseInvoice>[] = [
    { key: 'invoice_number', header: t('erp.invoice.list.number'),
      render: (r) => <a href={`/purchasing/invoices/${r.id}`} className="text-accent-primary hover:underline">{r.invoice_number}</a> },
    { key: 'invoice_date', header: t('erp.invoice.list.date'), render: (r) => r.invoice_date?.slice(0, 10) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone="neutral">{t(`erp.invoice.status.${r.status}`)}</Badge> },
    { key: 'grand_total', header: t('erp.detail.grand_total'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.grand_total)) },
    { key: 'amount_due', header: t('erp.detail.amount_due'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.amount_due)) },
  ];

  return (
    <DocumentView
      title={t('erp.nav.vendors')}
      number={language === 'ar' ? v.name_ar : v.name}
      statusBadge={<Badge tone={v.is_active ? 'success' : 'neutral'}>
        {t(v.is_active ? 'common.active' : 'common.inactive')}
      </Badge>}
      backTo="/purchasing/vendors"
      headerFields={[
        { label: t('erp.vendors.form.name'), value: v.name },
        { label: t('erp.vendors.form.name_ar'), value: v.name_ar },
        { label: t('erp.vendors.form.email'), value: v.email ?? '—' },
        { label: t('erp.vendors.form.phone'), value: v.phone ?? '—' },
        { label: t('erp.vendors.form.tax_number'), value: v.tax_number ?? '—' },
        { label: t('erp.vendors.form.payment_terms'), value: t(`erp.payment_terms.${v.payment_terms}`, { defaultValue: v.payment_terms }) },
        { label: t('erp.vendors.form.contact_person'),
          value: language === 'ar' ? (v.contact_person_ar ?? v.contact_person ?? '—') : (v.contact_person ?? '—') },
        { label: t('erp.vendors.form.address'),
          value: language === 'ar' ? (v.address_ar ?? v.address ?? '—') : (v.address ?? '—') },
      ]}
      extra={
        <>
          <Card>
            <CardHeader><div className="font-semibold">{t('erp.nav.purchase_orders')}</div></CardHeader>
            <CardBody className="p-0">
              <DataTable columns={oCols} rows={orders.data?.data ?? []} rowKey={(r) => r.id}
                loading={orders.isLoading} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader><div className="font-semibold">{t('erp.nav.purchase_invoices')}</div></CardHeader>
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
