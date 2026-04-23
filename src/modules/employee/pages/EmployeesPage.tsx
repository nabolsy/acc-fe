import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Lock, Plus, Search, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

import {
  Badge, Button, Card, CardBody, Input, Select, useToast,
} from '../../../components/ui';
import { ImportModal } from '../../../components/ImportModal';
import { useLanguage } from '../../../contexts/LanguageContext';
import { EmployeeFormModal } from '../components/EmployeeFormModal';
import { employeeApi } from '../api';
import type { Department, Employee, StoreEmployeePayload } from '../types';

const DEPARTMENT_TONES: Record<Department, 'info' | 'warning' | 'success' | 'neutral'> = {
  production: 'info',
  warehouse: 'warning',
  sales: 'success',
  accounting: 'info',
  management: 'warning',
  other: 'neutral',
};

export const EmployeesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();

  const [filters, setFilters] = useState<{ search?: string; department?: string }>({});
  const [searchDraft, setSearchDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const q = useQuery({
    queryKey: ['employees', filters],
    queryFn: () => employeeApi.list(filters),
  });

  const create = useMutation({
    mutationFn: (p: StoreEmployeePayload) => employeeApi.create(p),
    onSuccess: async () => {
      toast.success(t('erp.employee.saved'));
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: () => toast.error(t('common.save_failed', { defaultValue: 'Save failed.' })),
  });

  const applySearch = () => setFilters((f) => ({ ...f, search: searchDraft || undefined }));

  const rows = q.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.employee.title')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<Upload className="h-4 w-4" />} onClick={() => setImportOpen(true)}>
            {t('common.import')}
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            {t('erp.employee.add')}
          </Button>
        </div>
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Input placeholder={t('erp.employee.search_placeholder')}
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' ? applySearch() : undefined)}
              className="max-w-sm" />
            <Button variant="outline" icon={<Search className="h-4 w-4" />} onClick={applySearch}>
              {t('common.search')}
            </Button>
            <Select value={filters.department ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value || undefined }))}>
              <option value="">{t('erp.employee.any_department')}</option>
              {(['production', 'warehouse', 'sales', 'accounting', 'management', 'other'] as Department[]).map((d) => (
                <option key={d} value={d}>{t(`erp.employee.department.${d}`)}</option>
              ))}
            </Select>
          </div>

          {/* NO pagination: all rows shown in a scrollable region per spec. */}
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-bg-card text-xs uppercase text-text-secondary">
                <tr>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.number')}</th>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.name')}</th>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.department')}</th>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.position')}</th>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.work_center')}</th>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.shift')}</th>
                  <th className="border-b border-border px-3 py-2 text-start">{t('erp.employee.list.hire_date')}</th>
                </tr>
              </thead>
              <tbody>
                {q.isLoading ? (
                  <tr><td colSpan={7} className="px-3 py-6 text-center text-text-secondary">{t('common.loading')}</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={7} className="px-3 py-6 text-center text-text-secondary">{t('common.no_data')}</td></tr>
                ) : rows.map((e: Employee) => (
                  <tr key={e.id} className="border-b border-border hover:bg-bg-muted/30">
                    <td className="px-3 py-2 font-mono text-xs">
                      <Link to={`/employees/${e.id}`} className="text-accent-primary hover:underline">
                        {e.employee_number}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{language === 'ar' ? e.name_ar || e.name : e.name}</td>
                    <td className="px-3 py-2">
                      <Badge tone={DEPARTMENT_TONES[e.department]}>
                        {t(`erp.employee.department.${e.department}`)}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">{language === 'ar' ? e.position_ar || e.position : e.position}</td>
                    <td className="px-3 py-2">{e.work_center ? (language === 'ar' ? e.work_center.name_ar : e.work_center.name) : '—'}</td>
                    <td className="px-3 py-2">
                      <Badge tone="neutral">{t(`erp.employee.shift.${e.shift}`)}</Badge>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{e.hire_date?.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer status bar — signals the append-only contract to operators. */}
          <div className="flex items-center gap-2 border-t border-border bg-bg-muted/30 px-4 py-2 text-xs text-text-secondary">
            <Lock className="h-3.5 w-3.5" />
            <span>{t('erp.employee.append_only_banner')}</span>
            <span className="ms-auto">{t('erp.employee.total', { count: rows.length })}</span>
          </div>
        </CardBody>
      </Card>

      <EmployeeFormModal
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={(p) => create.mutateAsync(p).then(() => undefined)}
        submitting={create.isPending}
      />
      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        module="employees"
        title={t('erp.employee.add')}
        onDone={() => qc.invalidateQueries({ queryKey: ['employees'] })}
      />
    </div>
  );
};
