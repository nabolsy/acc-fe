import { apiClient } from '../../api/client';

export interface Attachment {
  id: string;
  company_id: string;
  attachable_type: string;
  attachable_id: string;
  filename: string;
  disk: string;
  path: string;
  mime_type: string | null;
  size: number;
  uploaded_by: string | null;
  created_at: string;
}

type Entity =
  | 'sales-invoice' | 'sales-order' | 'quotation' | 'sales-return'
  | 'purchase-invoice' | 'purchase-order' | 'purchase-return'
  | 'journal-entry' | 'vendor-payment' | 'customer-payment'
  | 'employee' | 'expense' | 'revenue';

const cr = { tokenKind: 'company' as const };
type Env<T> = { data: T };

export const attachmentApi = {
  async list(entity: Entity, id: string) {
    const { data } = await apiClient.get<Env<Attachment[]>>(`/attachments/${entity}/${id}`, cr);
    return data.data;
  },
  async upload(entity: Entity, id: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    const { data } = await apiClient.post<Env<Attachment>>(`/attachments/${entity}/${id}`, fd, {
      ...cr,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/attachments/${id}`, cr);
  },
  /** Build the inline-download URL. Auth header is auto-attached by axios. */
  downloadPath(id: string) {
    return `/attachments/download/${id}`;
  },
};
