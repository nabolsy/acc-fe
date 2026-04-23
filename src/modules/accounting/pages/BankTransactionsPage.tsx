import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  Badge, Card, CardBody, DataTable, DateRangeFilter, Select, type DataTableColumn, type DateRange,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { bankAccountApi, bankTransactionApi } from '../api';
import type { BankTransaction } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const BankTransactionsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 50 });

  const banks = useQuery({ queryKey: ['bank-accounts'], queryFn: () => bankAccountApi.list() });
  const q = useQuery({
    queryKey: ['bank-transactions', filters],
    queryFn: () => bankTransactionApi.list(filters),
    placeholderData: (p) => p,
  });

  const columns: DataTableColumn<BankTransaction>[] = [
    { key: 'transaction_date', header: t('erp.bank_tx.list.date'), render: (r) => r.transaction_date?.slice(0, 10) },
    { key: 'bank_account', header: t('erp.bank_tx.list.bank'),
      render: (r) => r.bank_account ? (language === 'ar' ? r.bank_account.bank_name_ar : r.bank_account.bank_name) : '—' },
    { key: 'description', header: t('erp.bank_tx.list.description') },
    { key: 'reference', header: t('erp.bank_tx.list.reference'), render: (r) => r.reference ?? '—' },
    { key: 'debit', header: t('erp.bank_tx.list.debit'), align: 'end', numeric: true,
      render: (r) => Number(r.debit) > 0 ? fmt(Number(r.debit)) : '—' },
    { key: 'credit', header: t('erp.bank_tx.list.credit'), align: 'end', numeric: true,
      render: (r) => Number(r.credit) > 0 ? fmt(Number(r.credit)) : '—' },
    { key: 'running_balance', header: t('erp.bank_tx.list.balance'), align: 'end', numeric: true,
      render: (r) => fmt(Number(r.running_balance)) },
    { key: 'is_reconciled', header: t('erp.bank_tx.list.reconciled'),
      render: (r) => <Badge tone={r.is_reconciled ? 'success' : 'neutral'}>{r.is_reconciled ? t('common.yes') : t('common.no')}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.bank_transactions')}</h1>

      <Card><CardBody className="p-0">
        <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
          <Select value={(filters.bank_account_id as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, bank_account_id: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.bank_tx.list.any_bank')}</option>
            {(banks.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.bank_name}</option>)}
          </Select>
          <div className="min-w-[22rem]">
            <DateRangeFilter
              value={{ from: (filters.from_date as string) ?? null, to: (filters.to_date as string) ?? null }}
              onChange={(r: DateRange) => setFilters((f) => ({ ...f, from_date: r.from ?? undefined, to_date: r.to ?? undefined, page: 1 }))}
            />
          </div>
          <Select value={(filters.reconciled as string) ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, reconciled: e.target.value || undefined, page: 1 }))}>
            <option value="">{t('erp.bank_tx.list.any_reconciled')}</option>
            <option value="true">{t('common.yes')}</option>
            <option value="false">{t('common.no')}</option>
          </Select>
        </div>

        <DataTable
          columns={columns}
          rows={q.data?.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          pagination={q.data?.meta}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
          exportFileName="bank-transactions"
        />
      </CardBody></Card>
    </div>
  );
};
