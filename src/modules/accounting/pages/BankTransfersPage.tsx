import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Plus } from 'lucide-react';

import {
  Button, Card, CardBody, DataTable, Input, Modal, Select, Textarea, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { bankAccountApi, bankTransferApi } from '../api';
import type { BankTransfer } from '../types';

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const BankTransfersPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<Record<string, unknown>>({ page: 1, per_page: 25 });

  const banks = useQuery({ queryKey: ['bank-accounts'], queryFn: () => bankAccountApi.list() });
  const q = useQuery({
    queryKey: ['bank-transfers', filters],
    queryFn: () => bankTransferApi.list(filters),
    placeholderData: (p) => p,
  });

  const columns: DataTableColumn<BankTransfer>[] = [
    { key: 'transfer_number', header: t('erp.bank_transfer.list.number') },
    { key: 'transfer_date', header: t('erp.bank_transfer.list.date'), render: (r) => r.transfer_date?.slice(0, 10) },
    { key: 'from_to', header: t('erp.bank_transfer.list.from_to'),
      render: (r) => <span className="flex items-center gap-1 text-xs">
        <span>{r.from_bank_account?.bank_name}</span>
        <ArrowRight className="h-3 w-3" />
        <span>{r.to_bank_account?.bank_name}</span>
      </span> },
    { key: 'amount', header: t('erp.bank_transfer.list.amount'), align: 'end', numeric: true, render: (r) => fmt(Number(r.amount)) },
    { key: 'reference', header: t('erp.bank_transfer.list.reference'), render: (r) => r.reference ?? '—' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.bank_transfers')}</h1>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('erp.bank_transfer.add')}</Button>
      </div>

      <Card><CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={q.data?.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          pagination={q.data?.meta}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onPerPageChange={(per_page) => setFilters((f) => ({ ...f, per_page, page: 1 }))}
          exportFileName="bank-transfers"
        />
      </CardBody></Card>

      <TransferFormModal
        open={open}
        banks={banks.data ?? []}
        onClose={() => setOpen(false)}
        onSaved={async () => { setOpen(false); await qc.invalidateQueries({ queryKey: ['bank-transfers'] }); await qc.invalidateQueries({ queryKey: ['bank-accounts'] }); toast.success(t('erp.bank_transfer.saved')); }}
      />
    </div>
  );
};

const TransferFormModal = ({
  open, banks, onClose, onSaved,
}: {
  open: boolean;
  banks: Array<{ id: string; bank_name: string; bank_name_ar: string; current_balance: number; currency: string }>;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [form, setForm] = useState({
    from_bank_account_id: '', to_bank_account_id: '', amount: 0,
    transfer_date: new Date().toISOString().slice(0, 10),
    reference: '', notes: '',
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      from_bank_account_id: banks[0]?.id ?? '', to_bank_account_id: banks[1]?.id ?? '',
      amount: 0, transfer_date: new Date().toISOString().slice(0, 10), reference: '', notes: '',
    });
  }, [open, banks]);

  const create = useMutation({
    mutationFn: (p: typeof form) => bankTransferApi.create(p),
    onSuccess: () => onSaved(),
    onError: (e: unknown) => {
      const r = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { errors?: Record<string,string[]>; message?: string } } }).response?.data : null;
      toast.error(r?.message ?? Object.values(r?.errors ?? {}).flat().join(' ') ?? t('erp.bank_transfer.failed'));
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.from_bank_account_id || !form.to_bank_account_id || form.from_bank_account_id === form.to_bank_account_id) {
      toast.error(t('erp.bank_transfer.same_error'));
      return;
    }
    if (Number(form.amount) <= 0) return;
    create.mutate(form);
  };

  return (
    <Modal open={open} onClose={onClose} size="md" title={t('erp.bank_transfer.add')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="bt-form" loading={create.isPending}>{t('common.save')}</Button>
      </>}
    >
      <form id="bt-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Select label={t('erp.bank_transfer.form.from')} required value={form.from_bank_account_id}
          onChange={(e) => setForm({ ...form, from_bank_account_id: e.target.value })}>
          <option value="">—</option>
          {banks.map((b) => <option key={b.id} value={b.id}>{b.bank_name} ({fmt(Number(b.current_balance))})</option>)}
        </Select>
        <Select label={t('erp.bank_transfer.form.to')} required value={form.to_bank_account_id}
          onChange={(e) => setForm({ ...form, to_bank_account_id: e.target.value })}>
          <option value="">—</option>
          {banks.map((b) => <option key={b.id} value={b.id}>{b.bank_name}</option>)}
        </Select>
        <Input label={t('erp.bank_transfer.form.amount')} type="number" step="0.01" min={0} required
          value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
        <Input label={t('erp.bank_transfer.form.date')} type="date" value={form.transfer_date}
          onChange={(e) => setForm({ ...form, transfer_date: e.target.value })} />
        <Input label={t('erp.bank_transfer.form.reference')} value={form.reference}
          onChange={(e) => setForm({ ...form, reference: e.target.value })} />
        <Textarea label={t('erp.bank_transfer.form.notes')} value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </form>
    </Modal>
  );
};
