import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Boxes, Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CenteredSpinner,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from '../../../components/ui';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { useLanguage } from '../../../contexts/LanguageContext';
import { warehouseApi } from '../api';
import type { Warehouse } from '../types';

export const WarehousesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const allowed = useCompanyAuthStore((s) => s.allowedBranches);
  const allBranches = useCompanyAuthStore((s) => s.selectedBranchId === null);

  const { data = [], isLoading } = useQuery({ queryKey: ['warehouses'], queryFn: warehouseApi.list });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['warehouses'] });

  const save = useMutation({
    mutationFn: async (payload: {
      name: string;
      name_ar: string;
      address?: string | null;
      address_ar?: string | null;
      branch_id?: string;
      is_active?: boolean;
    }) => {
      return editing
        ? warehouseApi.update(editing.id, payload)
        : warehouseApi.create(payload);
    },
    onSuccess: async () => {
      setOpen(false);
      setEditing(null);
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      await invalidate();
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const deactivate = useMutation({
    mutationFn: (id: string) => warehouseApi.deactivate(id),
    onSuccess: async () => { toast.success(t('erp.warehouses.deactivated')); await invalidate(); },
  });

  if (isLoading) return <CenteredSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t('erp.nav.warehouses')}</h1>
          <p className="text-sm text-text-secondary">{t('erp.warehouses.subtitle')}</p>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.warehouses.add')}
        </Button>
      </div>

      {data.length === 0 ? (
        <Card>
          <CardBody>
            <div className="py-16 text-center text-text-secondary">{t('common.no_data')}</div>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((w) => {
            const branch = allowed.find((b) => b.id === w.branch_id);
            const branchLabel = branch
              ? language === 'ar'
                ? branch.name_ar || branch.name
                : branch.name
              : '—';
            return (
              <Card key={w.id}>
                <CardHeader
                  title={language === 'ar' ? w.name_ar || w.name : w.name}
                  subtitle={w.address ?? '—'}
                  action={
                    <Badge tone={w.is_active ? 'success' : 'neutral'}>
                      {w.is_active ? t('common.active') : t('common.inactive')}
                    </Badge>
                  }
                />
                <CardBody className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-text-secondary">
                    {allBranches ? <Badge tone="info">{branchLabel}</Badge> : null}
                    <Badge tone="neutral">
                      <Boxes className="me-1 h-3 w-3" />
                      {t('erp.warehouses.product_count', { count: w.product_count ?? 0 })}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-text-secondary">{t('erp.warehouses.total_value')}</div>
                      <div className="text-lg font-semibold">
                        {Number(w.stock_total_value ?? 0).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => { setEditing(w); setOpen(true); }}
                        aria-label={t('common.edit')}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        disabled={!w.is_active}
                        onClick={() => {
                          if (window.confirm(t('erp.warehouses.confirm_delete', { name: w.name }))) {
                            deactivate.mutate(w.id);
                          }
                        }}
                        aria-label={t('common.delete')}
                      />
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <WarehouseFormModal
        open={open}
        initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(payload) => save.mutateAsync(payload)}
        submitting={save.isPending}
      />
    </div>
  );
};

const WarehouseFormModal = ({
  open, onClose, onSubmit, submitting, initial,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    name_ar: string;
    address?: string | null;
    address_ar?: string | null;
    branch_id?: string;
    is_active?: boolean;
  }) => Promise<unknown>;
  submitting?: boolean;
  initial?: Warehouse | null;
}) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const allowed = useCompanyAuthStore((s) => s.allowedBranches);
  const allBranches = useCompanyAuthStore((s) => s.selectedBranchId === null);
  const selectedBranchId = useCompanyAuthStore((s) => s.selectedBranchId);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [address, setAddress] = useState('');
  const [addressAr, setAddressAr] = useState('');
  const [branchId, setBranchId] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setNameAr(initial?.name_ar ?? '');
    setAddress(initial?.address ?? '');
    setAddressAr(initial?.address_ar ?? '');
    setBranchId(initial?.branch_id ?? selectedBranchId ?? allowed[0]?.id ?? '');
  }, [open, initial, selectedBranchId, allowed]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: Parameters<typeof onSubmit>[0] = {
      name,
      name_ar: nameAr,
      address: address || null,
      address_ar: addressAr || null,
    };
    if (!initial) payload.branch_id = branchId;
    await onSubmit(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={initial ? t('erp.warehouses.edit') : t('erp.warehouses.add')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="warehouse-form" loading={submitting}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="warehouse-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t('erp.warehouses.form.name')}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label={t('erp.warehouses.form.name_ar')}
          required
          value={nameAr}
          onChange={(e) => setNameAr(e.target.value)}
          dir="rtl"
        />
        <Textarea
          label={t('erp.warehouses.form.address')}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        <Textarea
          label={t('erp.warehouses.form.address_ar')}
          value={addressAr}
          onChange={(e) => setAddressAr(e.target.value)}
          dir="rtl"
        />
        {!initial && allBranches ? (
          <Select
            label={t('erp.warehouses.form.branch')}
            required
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="sm:col-span-2"
          >
            <option value="">—</option>
            {allowed.map((b) => (
              <option key={b.id} value={b.id}>
                {language === 'ar' ? b.name_ar || b.name : b.name}
              </option>
            ))}
          </Select>
        ) : null}
      </form>
    </Modal>
  );
};
