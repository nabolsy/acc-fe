import { apiClient } from '../api/client';

/**
 * Pulls a PDF from an authorized endpoint and either previews it in a new
 * tab (default) or forces a "Save as" download. Uses fetch via axios so
 * the existing Sanctum token interceptor is applied.
 *
 * Why not a plain <a href={url}>? The PDF endpoints sit behind auth and
 * we never put tokens in query strings. The blob URL route keeps creds
 * in headers where they belong.
 */
export async function downloadPdf(
  path: string,
  opts: { filename?: string; language?: 'ar' | 'en'; download?: boolean } = {},
): Promise<void> {
  const { filename, language = 'ar', download = false } = opts;
  const { data } = await apiClient.get<Blob>(path, {
    tokenKind: 'company',
    params: { lang: language, download: download ? 1 : undefined },
    responseType: 'blob',
  });

  const url = URL.createObjectURL(data);
  if (download) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename ?? 'document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    window.open(url, '_blank', 'noopener');
  }
  // Give the browser a tick to start consuming the URL before we revoke it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
