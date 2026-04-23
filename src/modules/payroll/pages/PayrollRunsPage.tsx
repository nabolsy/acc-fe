import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Download, FileText, Play, X } from 'lucide-react';

import {
  Badge, Button, Card, CardBody, CardHeader, CenteredSpinner,
  DataTable, Input, Modal, useToast, type DataTableColumn,
} from '../../../components/ui';
import { downloadPdf } from '../../../utils/downloadPdf';
import { useLanguage } from '../../../contexts/LanguageContext';
import { payrollApi, type PayrollRun, type Payslip } from '../api';

const STATUS_TONES: Record<PayrollRun['status'], 'neutral' | 'info' | 'success' | 'danger'> = {
  draft: 'neutral', processed: 'info', posted: 'success', cancelled: 'danger',
};

const fmt = (n: number | string) => Number(n).toLocaleString(undefined, {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

export const PayrollRunsPage = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();

  const [processOpen, setProcessOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['payroll-runs'], queryFn: () => payrollApi.list() });

  const post = useMutation({
    mutationFn: (id: string) => payrollApi.post(id),
    onSuccess: async () => { toast.success(t('erp.payroll.posted')); await qc.invalidateQueries({ queryKey: ['payroll-runs'] }); },
    onError: (e: unknown) => toast.error(errMsg(e) ?? t('common.save_failed', { defaultValue: 'Save failed' })),
  });
  const cancel = useMutation({
    mutationFn: (id: string) => payrollApi.cancel(id),
    onSuccess: async () => { toast.success(t('erp.payroll.cancelled')); await qc.invalidateQueries({ queryKey: ['payroll-runs'] }); },
  });

  const columns: DataTableColumn<PayrollRun>[] = [
    { key: 'period', header: t('erp.payroll.period') },
    { key: 'employee_count', header: t('erp.payroll.employees'), align: 'end', numeric: true },
    { key: 'gross_total', header: t('erp.payroll.gross'), align: 'end', numeric: true,
      render: (r) => fmt(r.gross_total) },
    { key: 'tax_total', header: t('erp.payroll.tax'), align: 'end', numeric: true,
      render: (r) => fmt(r.tax_total) },
    { key: 'social_insurance_total', header: t('erp.payroll.si'), align: 'end', numeric: true,
      render: (r) => fmt(r.social_insurance_total) },
    { key: 'net_total', header: t('erp.payroll.net'), align: 'end', numeric: true,
      render: (r) => <span className="font-semibold">{fmt(r.net_total)}</span> },
    { key: 'status', header: t('common.status'),
      render: (r) => <Badge tone={STATUS_TONES[r.status]}>{t(`erp.payroll.status.${r.status}`)}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('erp.nav.payroll')}</h1>
        <Button icon={<Play className="h-4 w-4" />} onClick={() => setProcessOpen(true)}>
          {t('erp.payroll.process_run')}
        </Button>
      </div>

      <Card><CardBody className="p-0">
        <DataTable
          columns={columns}
          rows={q.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
          exportFileName="payroll-runs"
          actions={(row) => (
            <>
              <Button variant="ghost" size="sm" icon={<FileText className="h-3.5 w-3.5" />}
                onClick={() => setDetailId(row.id)}
                title={t('common.view')} aria-label={t('common.view')} />
              {row.status === 'processed' ? (
                <Button variant="ghost" size="sm" icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.payroll.confirm_post'))) post.mutate(row.id); }}
                  title={t('erp.payroll.post')} aria-label={t('erp.payroll.post')} />
              ) : null}
              {['draft', 'processed'].includes(row.status) ? (
                <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                  onClick={() => { if (window.confirm(t('erp.payroll.confirm_cancel'))) cancel.mutate(row.id); }}
                  title={t('common.cancel')} aria-label={t('common.cancel')} />
              ) : null}
            </>
          )}
        />
      </CardBody></Card>

      <ProcessRunModal open={processOpen} onClose={() => setProcessOpen(false)}
        onSaved={async () => { setProcessOpen(false); await qc.invalidateQueries({ queryKey: ['payroll-runs'] }); }} />

      {detailId ? (
        <RunDetailModal runId={detailId} onClose={() => setDetailId(null)} />
      ) : null}
    </div>
  );
};

const errMsg = (e: unknown): string | undefined =>
  (e as { response?: { data?: { errors?: Record<string, string[]>, message?: string } } })
    ?.response?.data?.message
  ?? (e as { response?: { data?: { errors?: Record<string, string[]> } } })
    ?.response?.data?.errors
  ? JSON.stringify((e as { response: { data: { errors: Record<string, string[]> } } }).response.data.errors)
  : undefined;

const ProcessRunModal = ({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));

  const run = useMutation({
    mutationFn: () => payrollApi.process(period),
    onSuccess: async (d) => {
      toast.success(t('erp.payroll.processed', { count: d.employee_count }));
      await onSaved();
    },
    onError: (e: unknown) => toast.error(errMsg(e) ?? t('erp.payroll.process_failed')),
  });

  return (
    <Modal open={open} onClose={onClose} size="sm" title={t('erp.payroll.process_run')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={() => run.mutate()} loading={run.isPending}>{t('erp.payroll.process')}</Button>
      </>}
    >
      <div className="space-y-2">
        <p className="text-sm text-text-secondary">{t('erp.payroll.process_hint')}</p>
        <Input label={t('erp.payroll.period')} type="month" value={period}
          onChange={(e) => setPeriod(e.target.value)} />
      </div>
    </Modal>
  );
};

const RunDetailModal = ({ runId, onClose }: { runId: string; onClose: () => void }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const q = useQuery({ queryKey: ['payroll-run', runId], queryFn: () => payrollApi.show(runId) });

  if (q.isLoading) return (
    <Modal open onClose={onClose} size="lg" title={t('erp.payroll.run_detail')}
      footer={<Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>}
    ><CenteredSpinner /></Modal>
  );
  const d = q.data;
  if (!d) return null;

  const cols: DataTableColumn<Payslip>[] = [
    { key: 'employee', header: t('erp.payroll.employee'),
      render: (r) => r.employee ? (language === 'ar' ? r.employee.name_ar : r.employee.name) : '—' },
    { key: 'gross_pay', header: t('erp.payroll.gross'), align: 'end', numeric: true,
      render: (r) => fmt(r.gross_pay) },
    { key: 'income_tax', header: t('erp.payroll.tax'), align: 'end', numeric: true,
      render: (r) => fmt(r.income_tax) },
    { key: 'social_insurance_employee', header: t('erp.payroll.si_ee'), align: 'end', numeric: true,
      render: (r) => fmt(r.social_insurance_employee) },
    { key: 'total_deductions', header: t('erp.payroll.deductions'), align: 'end', numeric: true,
      render: (r) => fmt(r.total_deductions) },
    { key: 'net_pay', header: t('erp.payroll.net'), align: 'end', numeric: true,
      render: (r) => <span className="font-semibold">{fmt(r.net_pay)}</span> },
  ];

  return (
    <Modal open onClose={onClose} size="xl" title={`${t('erp.payroll.run_detail')} — ${d.period}`}
      footer={<Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>}
    >
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-4 text-sm">
          <Stat label={t('erp.payroll.gross')} v={fmt(d.gross_total)} />
          <Stat label={t('erp.payroll.tax')} v={fmt(d.tax_total)} />
          <Stat label={t('erp.payroll.si')} v={fmt(d.social_insurance_total)} />
          <Stat label={t('erp.payroll.net')} v={fmt(d.net_total)} emphasis />
        </div>
        <Card><CardHeader>
          <div className="font-semibold">{t('erp.payroll.payslips')}</div>
        </CardHeader><CardBody className="p-0">
          <DataTable
            columns={cols}
            rows={d.payslips ?? []}
            rowKey={(r) => r.id}
            actions={(r) => (
              <Button variant="ghost" size="sm" icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => downloadPdf(`/payroll-runs/payslips/${r.id}/pdf`, { filename: `payslip-${r.period}-${r.employee_id}.pdf` })}
                title={t('common.pdf')} aria-label={t('common.pdf')} />
            )}
          />
        </CardBody></Card>
      </div>
    </Modal>
  );
};

const Stat = ({ label, v, emphasis }: { label: string; v: string; emphasis?: boolean }) => (
  <div className="rounded-md border border-border bg-bg-muted/20 p-2">
    <div className="text-xs text-text-secondary">{label}</div>
    <div className={`text-lg ${emphasis ? 'font-semibold text-accent-primary' : 'font-medium'}`}>{v}</div>
  </div>
);
