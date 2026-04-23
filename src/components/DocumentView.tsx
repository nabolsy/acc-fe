import { type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Badge, Button, Card, CardBody, CardHeader } from './ui';

/**
 * Reusable document detail layout.
 *
 * Pages supply:
 *   - `title` + `number` + `statusBadge` for the header
 *   - `headerFields` for the key/value grid (date, customer, etc)
 *   - `lines` table (for doc types that have line items)
 *   - `totals` block (subtotal/tax/grand)
 *   - `actions` (send / accept / PDF / etc)
 *   - `extra` slot for anything else (allocations, linked docs, history)
 */
export interface DocumentField {
  label: string;
  value: ReactNode;
}

export interface DocumentLine {
  key: string;
  cells: ReactNode[];
}

export interface DocumentTotalRow {
  label: string;
  value: ReactNode;
  emphasis?: boolean;
}

export interface DocumentViewProps {
  title: string;
  number?: string | null;
  statusBadge?: ReactNode;
  backTo: string;
  headerFields: DocumentField[];
  lineColumns?: string[];
  lines?: DocumentLine[];
  totals?: DocumentTotalRow[];
  actions?: ReactNode;
  extra?: ReactNode;
}

export const DocumentView = ({
  title, number, statusBadge, backTo, headerFields, lineColumns, lines, totals, actions, extra,
}: DocumentViewProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" icon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(backTo)}>
            {t('common.back', { defaultValue: 'Back' })}
          </Button>
          <div>
            <div className="text-xs text-text-secondary">{title}</div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">{number ?? '—'}</h1>
              {statusBadge}
            </div>
          </div>
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>

      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-3">
          {headerFields.map((f, i) => (
            <div key={i}>
              <div className="text-xs text-text-secondary">{f.label}</div>
              <div className="mt-1 text-sm font-medium break-words">{f.value}</div>
            </div>
          ))}
        </CardBody>
      </Card>

      {lineColumns && lines ? (
        <Card>
          <CardHeader>
            <div className="font-semibold">{t('erp.detail.lines', { defaultValue: 'Lines' })}</div>
          </CardHeader>
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-bg-muted/40 text-xs text-text-secondary">
                  <tr>
                    {lineColumns.map((c, i) => (
                      <th key={i}
                        className={`py-2 ${i === lineColumns.length - 1 ? 'pe-4 text-end' : 'px-3 text-start'}`}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.key} className="border-t border-border">
                      {line.cells.map((cell, i) => (
                        <td key={i}
                          className={`py-2 ${i === line.cells.length - 1 ? 'pe-4 text-end' : 'px-3'}`}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {lines.length === 0 ? (
                    <tr>
                      <td className="py-6 text-center text-xs text-text-secondary" colSpan={lineColumns.length}>
                        {t('common.no_data')}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {totals ? (
        <Card>
          <CardBody className="max-w-md ms-auto">
            <div className="space-y-1 text-sm">
              {totals.map((row, i) => (
                <div key={i} className={`flex justify-between ${row.emphasis ? 'border-t border-border pt-2 mt-2 text-base font-semibold' : ''}`}>
                  <span className={row.emphasis ? '' : 'text-text-secondary'}>{row.label}</span>
                  <span>{row.value}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {extra}
    </div>
  );
};

export { Badge };
