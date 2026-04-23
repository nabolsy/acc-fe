import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, FileText, Paperclip, Trash2, Upload } from 'lucide-react';

import { apiClient } from '../../../api/client';
import { Badge, Button, useToast } from '../../../components/ui';
import { attachmentApi, type Attachment } from '../api';

interface Props {
  entity: Parameters<typeof attachmentApi.list>[0];
  entityId: string;
  title?: string;
  /** Hide uploader (read-only viewer). */
  readOnly?: boolean;
  className?: string;
}

const humanSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Drop-in attachments panel for any detail view. Lists existing files,
 * lets the user upload new ones, and deletes with a confirm. Downloads
 * stream through the auth interceptor (no token-in-URL).
 */
export const AttachmentPanel = ({ entity, entityId, title, readOnly, className }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const list = useQuery({
    queryKey: ['attachments', entity, entityId],
    queryFn: () => attachmentApi.list(entity, entityId),
    enabled: !!entityId,
  });

  const upload = useMutation({
    mutationFn: (file: File) => attachmentApi.upload(entity, entityId, file),
    onSuccess: async () => {
      toast.success(t('attachments.uploaded'));
      await qc.invalidateQueries({ queryKey: ['attachments', entity, entityId] });
    },
    onError: (e: unknown) => {
      const msg = typeof e === 'object' && e && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message : null;
      toast.error(msg ?? t('attachments.upload_failed'));
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => attachmentApi.delete(id),
    onSuccess: async () => {
      toast.success(t('attachments.deleted'));
      await qc.invalidateQueries({ queryKey: ['attachments', entity, entityId] });
    },
  });

  const pickFile = () => fileInput.current?.click();

  const handleFile = (f: File | null | undefined) => {
    if (!f) return;
    upload.mutate(f);
  };

  const open = async (a: Attachment) => {
    // Stream through axios so the token header rides along, then open the
    // resulting blob in a new tab. PDF viewers + images handle the mime.
    try {
      const { data } = await apiClient.get<Blob>(attachmentApi.downloadPath(a.id), {
        tokenKind: 'company', responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast.error(t('attachments.open_failed'));
    }
  };

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Paperclip className="h-4 w-4" />
          {title ?? t('attachments.title')}
          <Badge tone="neutral">{list.data?.length ?? 0}</Badge>
        </h3>
        {!readOnly ? (
          <Button variant="outline" size="sm" icon={<Upload className="h-3.5 w-3.5" />}
            onClick={pickFile} loading={upload.isPending}>
            {t('attachments.upload')}
          </Button>
        ) : null}
      </div>

      <input
        ref={fileInput}
        type="file"
        className="hidden"
        onChange={(e) => { handleFile(e.target.files?.[0]); e.currentTarget.value = ''; }}
      />

      {/* Drop zone */}
      {!readOnly ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault(); setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={pickFile}
          className={`mb-2 cursor-pointer rounded-md border-2 border-dashed px-3 py-3 text-center text-xs transition ${
            dragOver ? 'border-accent-primary bg-accent-primary/5' : 'border-border text-text-secondary hover:border-border-strong'
          }`}
        >
          {t('attachments.drop_hint')}
        </div>
      ) : null}

      {list.isLoading ? (
        <div className="px-3 py-4 text-center text-xs text-text-secondary">{t('common.loading')}</div>
      ) : (list.data ?? []).length === 0 ? (
        <div className="px-3 py-4 text-center text-xs text-text-secondary">{t('attachments.empty')}</div>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {list.data!.map((a) => (
            <li key={a.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <FileText className="h-4 w-4 shrink-0 text-text-secondary" />
              <button onClick={() => open(a)} className="flex-1 truncate text-start hover:text-accent-primary">
                {a.filename}
              </button>
              <span className="text-xs text-text-secondary">{humanSize(a.size)}</span>
              <Button variant="ghost" size="sm" icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => open(a)} aria-label={t('attachments.download')} />
              {!readOnly ? (
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => {
                    if (window.confirm(t('attachments.confirm_delete', { name: a.filename }))) {
                      remove.mutate(a.id);
                    }
                  }}
                  aria-label={t('common.delete')} />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
