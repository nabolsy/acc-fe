import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';

import { Badge, Card, CardBody, CardHeader, CenteredSpinner } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { employeeApi } from '../api';

export const EmployeeDetailPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { id = '' } = useParams();
  const q = useQuery({ queryKey: ['employee', id], queryFn: () => employeeApi.show(id), enabled: !!id });

  if (q.isLoading) return <CenteredSpinner />;
  const e = q.data;
  if (!e) return null;

  const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <div className="text-xs text-text-secondary">{label}</div>
      <div className="text-sm">{value || '—'}</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/employees"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-text-primary hover:bg-bg-secondary">
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', { defaultValue: 'Back' })}
        </Link>
        <h1 className="text-2xl font-semibold">{language === 'ar' ? e.name_ar : e.name}</h1>
        <span className="font-mono text-sm text-text-secondary">{e.employee_number}</span>
      </div>

      <Card>
        <CardHeader title={t('erp.employee.profile')} />
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label={t('erp.employee.form.name')} value={e.name} />
            <Field label={t('erp.employee.form.name_ar')} value={<span dir="rtl">{e.name_ar}</span>} />
            <Field label={t('erp.employee.form.email')} value={e.email} />
            <Field label={t('erp.employee.form.phone')} value={e.phone} />
            <Field label={t('erp.employee.form.position')} value={e.position} />
            <Field label={t('erp.employee.form.position_ar')} value={<span dir="rtl">{e.position_ar}</span>} />
            <Field label={t('erp.employee.form.department')}
              value={<Badge tone="info">{t(`erp.employee.department.${e.department}`)}</Badge>} />
            <Field label={t('erp.employee.form.shift')}
              value={<Badge tone="neutral">{t(`erp.employee.shift.${e.shift}`)}</Badge>} />
            <Field label={t('erp.employee.form.hire_date')} value={e.hire_date?.slice(0, 10)} />
            <Field label={t('erp.employee.form.work_center')}
              value={e.work_center ? (language === 'ar' ? e.work_center.name_ar : e.work_center.name) : '—'} />
            <Field label={t('erp.employee.branch')}
              value={e.branch ? (language === 'ar' ? e.branch.name_ar : e.branch.name) : '—'} />
            <Field label={t('erp.employee.created_at')} value={e.created_at?.replace('T', ' ').slice(0, 19) ?? '—'} />
          </div>
        </CardBody>
      </Card>

      <div className="flex items-center gap-2 rounded-md border border-border bg-bg-muted/30 px-3 py-2 text-xs text-text-secondary">
        <Lock className="h-3.5 w-3.5" />
        <span>{t('erp.employee.append_only_banner')}</span>
      </div>
    </div>
  );
};
