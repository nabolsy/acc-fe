import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, UserCheck } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, DataTable, DateInput, useToast,
  type DataTableColumn,
} from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { attendanceApi, type AttendanceRecord } from '../api';

const STATUS_TONES: Record<AttendanceRecord['status'], 'success' | 'danger' | 'warning' | 'info' | 'neutral'> = {
  present: 'success', absent: 'danger', half_day: 'warning', on_leave: 'info', holiday: 'neutral',
};

export const AttendancePage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const qc = useQueryClient();

  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [markDate, setMarkDate] = useState(today);

  const list = useQuery({
    queryKey: ['attendance', from, to],
    queryFn: () => attendanceApi.list({ from, to }),
  });

  const markAll = useMutation({
    mutationFn: () => attendanceApi.markAllPresent(markDate),
    onSuccess: async (d) => {
      toast.success(t('erp.attendance.marked_all', { count: d.marked }));
      await qc.invalidateQueries({ queryKey: ['attendance'] });
    },
  });

  const columns: DataTableColumn<AttendanceRecord>[] = [
    { key: 'attendance_date', header: t('erp.attendance.date'),
      render: (r) => r.attendance_date?.slice(0, 10) },
    { key: 'employee', header: t('erp.attendance.employee'),
      render: (r) => r.employee ? (language === 'ar' ? r.employee.name_ar : r.employee.name) : '—' },
    { key: 'shift', header: t('erp.attendance.shift'),
      render: (r) => t(`erp.employee.form.shifts.${r.shift}`, { defaultValue: r.shift }) },
    { key: 'check_in', header: t('erp.attendance.check_in'), render: (r) => r.check_in ?? '—' },
    { key: 'check_out', header: t('erp.attendance.check_out'), render: (r) => r.check_out ?? '—' },
    { key: 'hours_worked', header: t('erp.attendance.hours'), align: 'end', numeric: true,
      render: (r) => Number(r.hours_worked).toFixed(2) },
    { key: 'overtime_hours', header: t('erp.attendance.overtime'), align: 'end', numeric: true,
      render: (r) => Number(r.overtime_hours).toFixed(2) },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.attendance.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.attendance')}</h1>
        <div className="flex items-end gap-2">
          <div className="min-w-[10rem]">
            <DateInput label={t('erp.attendance.date')} value={markDate}
              onChange={(e) => setMarkDate(e.target.value)} />
          </div>
          <Button icon={<UserCheck className="h-4 w-4" />} loading={markAll.isPending}
            onClick={() => { if (window.confirm(t('erp.attendance.confirm_mark_all'))) markAll.mutate(); }}>
            {t('erp.attendance.mark_all_present')}
          </Button>
        </div>
      </div>

      <Card><CardBody className="p-0">
        <div className="flex items-end gap-2 border-b border-border px-4 py-3">
          <div className="min-w-[10rem]">
            <DateInput label={t('erp.attendance.from')} value={from}
              onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="min-w-[10rem]">
            <DateInput label={t('erp.attendance.to')} value={to}
              onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button variant="outline" icon={<CheckCircle2 className="h-4 w-4" />}
            onClick={() => list.refetch()}>
            {t('common.apply')}
          </Button>
        </div>
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(r) => r.id}
          loading={list.isLoading}
          exportFileName="attendance"
        />
      </CardBody></Card>
    </div>
  );
};
