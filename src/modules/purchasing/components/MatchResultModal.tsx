import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle } from 'lucide-react';

import { Badge, Button, Modal } from '../../../components/ui';
import type { MatchResult } from '../types';

interface MatchResultModalProps {
  open: boolean;
  result: MatchResult | null;
  onClose: () => void;
}

export const MatchResultModal = ({ open, result, onClose }: MatchResultModalProps) => {
  const { t } = useTranslation();

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={t('erp.invoice.match.title')}
      subtitle={
        result ? (
          <Badge tone={result.match_status === 'matched' ? 'success' : 'danger'}>
            {t(`erp.invoice.match_status.${result.match_status}`)}
          </Badge>
        ) : undefined
      }
      footer={<Button onClick={onClose}>{t('common.close')}</Button>}
    >
      {!result ? null : (
        <div className="rounded-card border border-border">
          <table className="w-full text-sm">
            <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-3 py-2 text-start">{t('erp.invoice.match.product')}</th>
                <th className="px-3 py-2 text-end">{t('erp.invoice.match.ordered')}</th>
                <th className="px-3 py-2 text-end">{t('erp.invoice.match.received')}</th>
                <th className="px-3 py-2 text-end">{t('erp.invoice.match.billed')}</th>
                <th className="px-3 py-2 text-end">{t('erp.invoice.match.delta')}</th>
                <th className="px-3 py-2 text-center">{t('erp.invoice.match.status')}</th>
              </tr>
            </thead>
            <tbody>
              {result.lines.map((line) => (
                <tr key={line.product_id} className="border-t border-border">
                  <td className="px-3 py-2 font-mono text-xs">{line.product_id.slice(0, 8)}…</td>
                  <td className="px-3 py-2 text-end tabular-nums">{line.ordered.toFixed(2)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{line.received.toFixed(2)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{line.billed.toFixed(2)}</td>
                  <td className={`px-3 py-2 text-end tabular-nums ${line.delta !== 0 ? 'text-accent-danger' : 'text-text-secondary'}`}>
                    {line.delta > 0 ? '+' : ''}{line.delta.toFixed(2)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {line.matches
                      ? <CheckCircle2 className="mx-auto h-4 w-4 text-accent-success" />
                      : <XCircle className="mx-auto h-4 w-4 text-accent-danger" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
};
