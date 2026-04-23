import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, Input, Modal, SearchSelect, Select, Tabs, useToast,
} from '../../../components/ui';
import {
  accountTypeApi, categoryApi, coaApi, costCenterApi, currencyApi, exchangeRateApi,
  whtApi, type CostCenter, type Currency, type WhtRate,
} from '../api';
import type { AccountType, Category, AccountCategory, NormalBalance } from '../types';

type Tab = 'types' | 'revenue_categories' | 'expense_categories' | 'wht_rates'
  | 'currencies' | 'cost_centers';

export const AccountingSetupPage = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('types');

  const tabs = [
    { value: 'types' as const, label: t('erp.setup.account_types') },
    { value: 'revenue_categories' as const, label: t('erp.setup.revenue_categories') },
    { value: 'expense_categories' as const, label: t('erp.setup.expense_categories') },
    { value: 'wht_rates' as const, label: t('erp.setup.wht_rates') },
    { value: 'currencies' as const, label: t('erp.setup.currencies') },
    { value: 'cost_centers' as const, label: t('erp.setup.cost_centers') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('erp.nav.accounting_setup')}</h1>
      <Card>
        <div className="border-b border-border">
          <Tabs<Tab> tabs={tabs} value={tab} onChange={setTab} />
        </div>
        <CardBody>
          {tab === 'types' && <TypesTab />}
          {tab === 'revenue_categories' && <CategoryTab kind="revenue" />}
          {tab === 'expense_categories' && <CategoryTab kind="expense" />}
          {tab === 'wht_rates' && <WhtRatesTab />}
          {tab === 'currencies' && <CurrenciesTab />}
          {tab === 'cost_centers' && <CostCentersTab />}
        </CardBody>
      </Card>
    </div>
  );
};

const CurrenciesTab = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const currencies = useQuery({ queryKey: ['currencies'], queryFn: () => currencyApi.list() });
  const rates = useQuery({ queryKey: ['exchange-rates'], queryFn: () => exchangeRateApi.list() });

  const remove = useMutation({
    mutationFn: (id: string) => exchangeRateApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.setup.deleted')); await qc.invalidateQueries({ queryKey: ['exchange-rates'] }); },
  });

  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-sm font-semibold">{t('erp.setup.active_currencies')}</h3>
        <div className="flex flex-wrap gap-2">
          {currencies.data?.map((c) => (
            <Badge key={c.code} tone="info">{c.code} — {c.symbol} — {c.name}</Badge>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t('erp.setup.exchange_rates')}</h3>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          {t('erp.setup.add_rate')}
        </Button>
      </div>

      <table className="w-full text-sm">
        <thead className="text-start text-xs text-text-secondary">
          <tr>
            <th className="py-2 text-start">{t('erp.setup.fx.from')}</th>
            <th className="py-2 text-start">{t('erp.setup.fx.to')}</th>
            <th className="py-2 text-end">{t('erp.setup.fx.rate')}</th>
            <th className="py-2 text-start">{t('erp.setup.fx.effective')}</th>
            <th className="py-2 text-start">{t('erp.setup.fx.source')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rates.data?.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="py-2">{r.from_currency}</td>
              <td className="py-2">{r.to_currency}</td>
              <td className="py-2 text-end">{Number(r.rate).toFixed(4)}</td>
              <td className="py-2">{r.effective_date?.slice(0, 10)}</td>
              <td className="py-2 text-xs text-text-secondary">{r.source ?? '—'}</td>
              <td className="py-2 text-end">
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.setup.confirm_delete_rate'))) remove.mutate(r.id); }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <RateFormModal open={open} onClose={() => setOpen(false)}
        currencies={currencies.data ?? []}
        onSaved={async () => { setOpen(false); await qc.invalidateQueries({ queryKey: ['exchange-rates'] }); }} />
    </div>
  );
};

const RateFormModal = ({
  open, onClose, onSaved, currencies,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void>; currencies: Currency[] }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    from_currency: '', to_currency: '', rate: 0, effective_date: today, source: 'manual',
  });

  const create = useMutation({
    mutationFn: () => exchangeRateApi.create(form),
    onSuccess: () => onSaved(),
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const opts = currencies.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}` }));

  return (
    <Modal open={open} onClose={onClose} size="md" title={t('erp.setup.add_rate')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="rate-form" loading={create.isPending}
          disabled={!form.from_currency || !form.to_currency || !form.rate}>
          {t('common.save')}
        </Button>
      </>}
    >
      <form id="rate-form" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
        className="grid gap-3 sm:grid-cols-2">
        <SearchSelect label={t('erp.setup.fx.from')} required value={form.from_currency || null}
          onChange={(v) => setForm({ ...form, from_currency: v ?? '' })} options={opts} />
        <SearchSelect label={t('erp.setup.fx.to')} required value={form.to_currency || null}
          onChange={(v) => setForm({ ...form, to_currency: v ?? '' })} options={opts} />
        <Input label={t('erp.setup.fx.rate')} type="number" step="0.0001" min={0.0001} required
          value={form.rate}
          onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })} />
        <Input label={t('erp.setup.fx.effective')} type="date" required
          value={form.effective_date}
          onChange={(e) => setForm({ ...form, effective_date: e.target.value })} />
        <Input label={t('erp.setup.fx.source')} value={form.source}
          onChange={(e) => setForm({ ...form, source: e.target.value })} />
      </form>
    </Modal>
  );
};

const CostCentersTab = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CostCenter | null>(null);

  const q = useQuery({ queryKey: ['cost-centers'], queryFn: () => costCenterApi.list() });

  const save = useMutation({
    mutationFn: async (p: Partial<CostCenter>) =>
      editing ? costCenterApi.update(editing.id, p) : costCenterApi.create(p),
    onSuccess: async () => {
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      setOpen(false); setEditing(null);
      await qc.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const remove = useMutation({
    mutationFn: (id: string) => costCenterApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.setup.deleted')); await qc.invalidateQueries({ queryKey: ['cost-centers'] }); },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t('erp.setup.cost_centers')}</h3>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.setup.add_cost_center')}
        </Button>
      </div>

      <table className="w-full text-sm">
        <thead className="text-start text-xs text-text-secondary">
          <tr>
            <th className="py-2 text-start">{t('erp.setup.cc.code')}</th>
            <th className="py-2 text-start">{t('erp.setup.cc.name')}</th>
            <th className="py-2 text-start">{t('erp.setup.cc.name_ar')}</th>
            <th className="py-2 text-start">{t('erp.setup.cc.parent')}</th>
            <th className="py-2 text-start">{t('common.status')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {q.data?.map((c) => (
            <tr key={c.id} className="border-t border-border">
              <td className="py-2 font-mono">{c.code}</td>
              <td className="py-2">{c.name}</td>
              <td className="py-2" dir="rtl">{c.name_ar}</td>
              <td className="py-2 text-xs text-text-secondary">{c.parent?.name ?? '—'}</td>
              <td className="py-2">
                <Badge tone={c.is_active ? 'success' : 'neutral'}>
                  {t(c.is_active ? 'common.active' : 'common.inactive')}
                </Badge>
              </td>
              <td className="py-2 text-end">
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(c); setOpen(true); }} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.setup.confirm_deactivate'))) remove.mutate(c.id); }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <CostCenterFormModal open={open} editing={editing} parents={q.data ?? []}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSave={(p) => save.mutate(p)}
        saving={save.isPending} />
    </div>
  );
};

const CostCenterFormModal = ({
  open, onClose, onSave, saving, editing, parents,
}: {
  open: boolean; onClose: () => void; onSave: (p: Partial<CostCenter>) => void;
  saving: boolean; editing: CostCenter | null; parents: CostCenter[];
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    code: '', name: '', name_ar: '', parent_id: null as string | null, is_active: true,
  });
  useEffect(() => {
    if (editing) setForm({
      code: editing.code, name: editing.name, name_ar: editing.name_ar,
      parent_id: editing.parent_id, is_active: editing.is_active,
    });
    else setForm({ code: '', name: '', name_ar: '', parent_id: null, is_active: true });
  }, [editing, open]);

  const parentOpts = parents.filter((p) => p.id !== editing?.id)
    .map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` }));

  return (
    <Modal open={open} onClose={onClose} size="md"
      title={editing ? t('erp.setup.edit_cost_center') : t('erp.setup.add_cost_center')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="cc-form" loading={saving}>{t('common.save')}</Button>
      </>}
    >
      <form id="cc-form" onSubmit={(e) => { e.preventDefault(); onSave(form); }}
        className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.setup.cc.code')} required value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <Input label={t('erp.setup.cc.name')} required value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label={t('erp.setup.cc.name_ar')} required dir="rtl" value={form.name_ar}
          onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
        <SearchSelect label={t('erp.setup.cc.parent')} value={form.parent_id}
          onChange={(v) => setForm({ ...form, parent_id: v })} options={parentOpts} />
      </form>
    </Modal>
  );
};

const WhtRatesTab = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WhtRate | null>(null);

  const q = useQuery({ queryKey: ['wht-rates'], queryFn: () => whtApi.list() });
  const coa = useQuery({ queryKey: ['coa'], queryFn: () => coaApi.list() });

  const save = useMutation({
    mutationFn: async (p: Partial<WhtRate>) => editing ? whtApi.update(editing.id, p) : whtApi.create(p),
    onSuccess: async () => {
      toast.success(t('common.saved', { defaultValue: 'Saved.' }));
      setOpen(false); setEditing(null);
      await qc.invalidateQueries({ queryKey: ['wht-rates'] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => whtApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.setup.deleted')); await qc.invalidateQueries({ queryKey: ['wht-rates'] }); },
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.setup.add_wht_rate')}
        </Button>
      </div>

      <table className="w-full text-sm">
        <thead className="bg-bg-muted/30 text-xs text-text-secondary">
          <tr>
            <th className="px-3 py-2 text-start">{t('erp.setup.wht.code')}</th>
            <th className="px-3 py-2 text-start">{t('erp.setup.wht.name')}</th>
            <th className="px-3 py-2 text-end">{t('erp.setup.wht.rate')}</th>
            <th className="px-3 py-2 text-start">{t('erp.setup.wht.payable_account')}</th>
            <th className="px-3 py-2 text-end">{t('common.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {(q.data ?? []).map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="px-3 py-2 font-mono text-xs">{r.code}</td>
              <td className="px-3 py-2">{r.name}</td>
              <td className="px-3 py-2 text-end font-medium">{Number(r.rate).toFixed(2)}%</td>
              <td className="px-3 py-2 text-xs">{r.payable_account ? `${r.payable_account.code} — ${r.payable_account.name}` : '—'}</td>
              <td className="px-3 py-2 text-end">
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(r); setOpen(true); }} aria-label={t('common.edit')} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.setup.confirm_delete', { name: r.name }))) remove.mutate(r.id); }}
                  aria-label={t('common.delete')} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <WhtFormModal
        open={open} initial={editing}
        accounts={coa.data ?? []}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};

const WhtFormModal = ({
  open, initial, accounts, onClose, onSubmit, submitting,
}: {
  open: boolean; initial: WhtRate | null;
  accounts: Array<{ id: string; code: string; name: string }>;
  onClose: () => void;
  onSubmit: (p: Partial<WhtRate>) => Promise<void>; submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<Partial<WhtRate>>({ code: '', name: '', name_ar: '', rate: 0, payable_account_id: null, is_active: true });
  useEffect(() => {
    if (!open) return;
    setForm(initial ?? { code: '', name: '', name_ar: '', rate: 0, payable_account_id: null, is_active: true });
  }, [open, initial]);

  const liabilityAccounts = accounts.filter((a) => a.code?.startsWith('2'));

  const submit = async (e: FormEvent) => { e.preventDefault(); await onSubmit(form); };

  return (
    <Modal open={open} onClose={onClose} size="md"
      title={initial ? t('erp.setup.edit_wht_rate') : t('erp.setup.add_wht_rate')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="wht-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="wht-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.setup.wht.code')} required value={form.code ?? ''}
          onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <Input label={t('erp.setup.wht.rate')} type="number" step="0.01" min={0} max={100} required
          value={form.rate ?? 0} onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })} />
        <Input label={t('erp.setup.wht.name')} required value={form.name ?? ''}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label={t('erp.setup.wht.name_ar')} required dir="rtl" value={form.name_ar ?? ''}
          onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
        <div className="sm:col-span-2">
          <SearchSelect
            label={t('erp.setup.wht.payable_account')}
            value={form.payable_account_id ?? null}
            onChange={(v) => setForm({ ...form, payable_account_id: v })}
            options={liabilityAccounts.map((a) => ({
              value: a.id, label: `${a.code} — ${a.name}`,
            }))}
          />
        </div>
      </form>
    </Modal>
  );
};

const CATEGORY_OPTIONS: AccountCategory[] = ['assets', 'liabilities', 'equity', 'revenue', 'expenses'];

const TypesTab = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['account-types'], queryFn: () => accountTypeApi.list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AccountType | null>(null);

  const save = useMutation({
    mutationFn: async (p: Partial<AccountType>) => editing ? accountTypeApi.update(editing.id, p) : accountTypeApi.create(p),
    onSuccess: async () => { toast.success(t('common.saved', { defaultValue: 'Saved.' })); setOpen(false); setEditing(null); await qc.invalidateQueries({ queryKey: ['account-types'] }); },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });
  const remove = useMutation({
    mutationFn: (id: string) => accountTypeApi.delete(id),
    onSuccess: async () => { toast.success(t('erp.setup.deleted')); await qc.invalidateQueries({ queryKey: ['account-types'] }); },
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.setup.add_type')}
        </Button>
      </div>

      <table className="w-full text-sm">
        <thead className="bg-bg-muted/30 text-xs text-text-secondary"><tr>
          <th className="px-3 py-2 text-start">{t('erp.setup.type.code')}</th>
          <th className="px-3 py-2 text-start">{t('erp.setup.type.name')}</th>
          <th className="px-3 py-2 text-start">{t('erp.setup.type.category')}</th>
          <th className="px-3 py-2 text-start">{t('erp.setup.type.normal')}</th>
          <th className="px-3 py-2 text-end">{t('common.actions')}</th>
        </tr></thead>
        <tbody>
          {(q.data ?? []).map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="px-3 py-2 font-mono text-xs">{r.code}</td>
              <td className="px-3 py-2">{r.name}</td>
              <td className="px-3 py-2"><Badge tone="neutral">{t(`erp.acct.category.${r.category}`)}</Badge></td>
              <td className="px-3 py-2"><Badge tone={r.normal_balance === 'debit' ? 'info' : 'warning'}>
                {t(`erp.acct.normal.${r.normal_balance}`)}</Badge></td>
              <td className="px-3 py-2 text-end">
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(r); setOpen(true); }} aria-label={t('common.edit')} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.setup.confirm_delete', { name: r.name }))) remove.mutate(r.id); }}
                  aria-label={t('common.delete')} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <TypeFormModal
        open={open} initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};

const TypeFormModal = ({
  open, initial, onClose, onSubmit, submitting,
}: {
  open: boolean; initial: AccountType | null;
  onClose: () => void;
  onSubmit: (p: Partial<AccountType>) => Promise<void>; submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<Partial<AccountType>>({
    name: '', name_ar: '', code: '', normal_balance: 'debit', category: 'assets', is_active: true,
  });
  useEffect(() => {
    if (!open) return;
    setForm(initial ?? { name: '', name_ar: '', code: '', normal_balance: 'debit', category: 'assets', is_active: true });
  }, [open, initial]);
  const submit = async (e: FormEvent) => { e.preventDefault(); await onSubmit(form); };

  return (
    <Modal open={open} onClose={onClose} size="md"
      title={initial ? t('erp.setup.edit_type') : t('erp.setup.add_type')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="atype-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="atype-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label={t('erp.setup.type.code')} required value={form.code ?? ''} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <Select label={t('erp.setup.type.category')} required value={form.category ?? 'assets'}
          onChange={(e) => setForm({ ...form, category: e.target.value as AccountCategory })}>
          {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{t(`erp.acct.category.${c}`)}</option>)}
        </Select>
        <Input label={t('erp.setup.type.name')} required value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label={t('erp.setup.type.name_ar')} required dir="rtl" value={form.name_ar ?? ''} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
        <Select label={t('erp.setup.type.normal')} value={form.normal_balance ?? 'debit'}
          onChange={(e) => setForm({ ...form, normal_balance: e.target.value as NormalBalance })}>
          <option value="debit">{t('erp.acct.normal.debit')}</option>
          <option value="credit">{t('erp.acct.normal.credit')}</option>
        </Select>
      </form>
    </Modal>
  );
};

const CategoryTab = ({ kind }: { kind: 'revenue' | 'expense' }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const api = categoryApi(kind);
  const q = useQuery({ queryKey: [`${kind}-categories`], queryFn: () => api.list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const save = useMutation({
    mutationFn: async (p: Partial<Category>) => editing ? api.update(editing.id, p) : api.create(p),
    onSuccess: async () => { toast.success(t('common.saved', { defaultValue: 'Saved.' })); setOpen(false); setEditing(null); await qc.invalidateQueries({ queryKey: [`${kind}-categories`] }); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(id),
    onSuccess: async () => { toast.success(t('erp.setup.deleted')); await qc.invalidateQueries({ queryKey: [`${kind}-categories`] }); },
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setOpen(true); }}>
          {t('erp.setup.add_category')}
        </Button>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-bg-muted/30 text-xs text-text-secondary"><tr>
          <th className="px-3 py-2 text-start">{t('erp.setup.cat.name')}</th>
          <th className="px-3 py-2 text-start">{t('erp.setup.cat.name_ar')}</th>
          <th className="px-3 py-2 text-end">{t('common.actions')}</th>
        </tr></thead>
        <tbody>
          {(q.data ?? []).map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="px-3 py-2">{r.name}</td>
              <td className="px-3 py-2" dir="rtl">{r.name_ar}</td>
              <td className="px-3 py-2 text-end">
                <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => { setEditing(r); setOpen(true); }} aria-label={t('common.edit')} />
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.setup.confirm_delete', { name: r.name }))) remove.mutate(r.id); }}
                  aria-label={t('common.delete')} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <CategoryFormModal
        open={open} initial={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSubmit={(p) => save.mutateAsync(p).then(() => undefined)}
        submitting={save.isPending}
      />
    </div>
  );
};

const CategoryFormModal = ({
  open, initial, onClose, onSubmit, submitting,
}: {
  open: boolean; initial: Category | null;
  onClose: () => void;
  onSubmit: (p: Partial<Category>) => Promise<void>; submitting?: boolean;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<Partial<Category>>({ name: '', name_ar: '', is_active: true });
  useEffect(() => {
    if (!open) return;
    setForm(initial ?? { name: '', name_ar: '', is_active: true });
  }, [open, initial]);
  const submit = async (e: FormEvent) => { e.preventDefault(); await onSubmit(form); };

  return (
    <Modal open={open} onClose={onClose} size="sm"
      title={initial ? t('erp.setup.edit_category') : t('erp.setup.add_category')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="cat-form" loading={submitting}>{t('common.save')}</Button>
      </>}
    >
      <form id="cat-form" onSubmit={submit} className="grid gap-3">
        <Input label={t('erp.setup.cat.name')} required value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label={t('erp.setup.cat.name_ar')} required dir="rtl" value={form.name_ar ?? ''} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
      </form>
    </Modal>
  );
};
