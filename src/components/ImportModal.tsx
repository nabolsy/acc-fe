import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';

import { Badge, Button, Modal, useToast } from './ui';
import { apiClient } from '../api/client';

interface PreviewRow { _row: number; [k: string]: unknown }
interface ErrorRow { row: number; errors: string[] }

interface PreviewResponse {
  valid_rows: PreviewRow[];
  error_rows: ErrorRow[];
  summary: { total: number; valid: number; invalid: number };
}

interface CommitResponse {
  summary: { total: number; valid: number; invalid: number };
  committed: number;
  validation_errors: ErrorRow[];
  commit_errors: Array<{ row: number | null; message: string }>;
}

/**
 * Generic Excel import modal. Supply the module slug (`products`,
 * `customers`, etc) and the operator gets a 3-step flow:
 *   1. download a template
 *   2. upload their file, see a validated preview
 *   3. click Commit → we re-upload + persist
 */
export const ImportModal = ({
  open, onClose, module, onDone, title,
}: {
  open: boolean;
  onClose: () => void;
  module: 'products' | 'customers' | 'vendors' | 'coa' | 'employees';
  onDone?: () => void;
  title: string;
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);

  const reset = () => { setFile(null); setPreview(null); };

  const downloadTemplate = async () => {
    try {
      const { data } = await apiClient.get(`/import/${module}/template`, {
        tokenKind: 'company', responseType: 'blob',
      });
      const url = URL.createObjectURL(data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${module}-template.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(t('import.download_failed'));
    }
  };

  const previewMut = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('no file');
      const form = new FormData();
      form.append('file', file);
      const { data } = await apiClient.post<{ data: PreviewResponse }>(
        `/import/${module}/preview`, form,
        { tokenKind: 'company', headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data.data;
    },
    onSuccess: (d) => setPreview(d),
    onError: () => toast.error(t('import.preview_failed')),
  });

  const commitMut = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('no file');
      const form = new FormData();
      form.append('file', file);
      const { data } = await apiClient.post<{ data: CommitResponse }>(
        `/import/${module}/commit`, form,
        { tokenKind: 'company', headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data.data;
    },
    onSuccess: (d) => {
      toast.success(t('import.committed', { count: d.committed }));
      reset();
      onClose();
      onDone?.();
    },
    onError: () => toast.error(t('import.commit_failed')),
  });

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      size="xl"
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>
            {t('common.cancel')}
          </Button>
          {preview && preview.summary.valid > 0 ? (
            <Button icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => commitMut.mutate()}
              loading={commitMut.isPending}>
              {t('import.commit_n', { n: preview.summary.valid })}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" icon={<Download className="h-4 w-4" />}
            onClick={downloadTemplate}>
            {t('import.download_template')}
          </Button>
          <span className="text-xs text-text-secondary">
            {t('import.download_hint')}
          </span>
        </div>

        <div className="rounded-md border border-dashed border-border bg-bg-muted/20 p-4">
          <label className="flex flex-col items-center justify-center gap-2 cursor-pointer">
            <FileSpreadsheet className="h-8 w-8 text-text-secondary" />
            <span className="text-sm">
              {file ? file.name : t('import.drop_file')}
            </span>
            <input
              type="file"
              className="hidden"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                setPreview(null);
              }}
            />
          </label>
          {file ? (
            <div className="mt-3 flex items-center justify-center gap-2">
              <Button size="sm" icon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => previewMut.mutate()} loading={previewMut.isPending}>
                {t('import.preview')}
              </Button>
              <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
                onClick={reset}>
                {t('common.clear')}
              </Button>
            </div>
          ) : null}
        </div>

        {preview ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">{t('import.total')}: {preview.summary.total}</Badge>
              <Badge tone="success">{t('import.valid')}: {preview.summary.valid}</Badge>
              {preview.summary.invalid > 0 ? (
                <Badge tone="danger">{t('import.invalid')}: {preview.summary.invalid}</Badge>
              ) : null}
            </div>

            {preview.error_rows.length > 0 ? (
              <div className="rounded-md border border-rose-500/30 bg-rose-500/5 p-3">
                <div className="mb-2 text-sm font-semibold text-rose-600">{t('import.invalid_rows')}</div>
                <ul className="space-y-1 text-xs text-rose-700">
                  {preview.error_rows.map((e) => (
                    <li key={e.row}>
                      <strong>{t('import.row')} {e.row}:</strong> {e.errors.join(', ')}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {preview.valid_rows.length > 0 ? (
              <div className="overflow-auto rounded-md border border-border max-h-64">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-bg-muted/60">
                    <tr>
                      <th className="text-start px-2 py-1">{t('import.row')}</th>
                      {Object.keys(preview.valid_rows[0])
                        .filter((k) => k !== '_row').map((k) => (
                        <th key={k} className="text-start px-2 py-1">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.valid_rows.slice(0, 20).map((r) => (
                      <tr key={r._row} className="border-t border-border">
                        <td className="px-2 py-1">{r._row}</td>
                        {Object.entries(r).filter(([k]) => k !== '_row').map(([k, v]) => (
                          <td key={k} className="px-2 py-1 truncate max-w-[14rem]">{String(v ?? '')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.valid_rows.length > 20 ? (
                  <div className="p-2 text-center text-xs text-text-secondary">
                    {t('import.showing_first_n', { n: 20, total: preview.valid_rows.length })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
};
