import { useMemo, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Badge } from './Badge';
import { useCompanyAuthStore } from '../../store/companyAuthStore';
import { useLanguage } from '../../contexts/LanguageContext';
import { cn } from '../../utils/cn';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  /** Align content. Defaults to 'start'; use 'end' for numerics (stays LTR in RTL mode). */
  align?: 'start' | 'end' | 'center';
  /** For CSV export — return the raw cell value. Falls back to render() output if omitted. */
  csv?: (row: T) => string | number | null | undefined;
  /** Hide on narrow screens. */
  hideOnMobile?: boolean;
  /** Fixed width (e.g. "120px"). */
  width?: string;
  /** Force numeric styling (LTR digits + tabular-nums). */
  numeric?: boolean;
}

export interface DataTableSort {
  column: string;
  direction: 'asc' | 'desc';
}

export interface DataTablePagination {
  current_page: number;
  last_page: number;
  total: number;
  from: number | null;
  to: number | null;
  per_page: number;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  sort?: DataTableSort;
  onSortChange?: (next: DataTableSort) => void;
  pagination?: DataTablePagination;
  onPageChange?: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  pageSizeOptions?: number[];
  actions?: (row: T) => ReactNode;
  emptyMessage?: ReactNode;
  /** When the global scope is "All Branches", inject a Branch column automatically. */
  showBranchColumn?: boolean;
  /** Extract the branch id off a row to render that auto-branch column. */
  branchIdAccessor?: (row: T) => string | null | undefined;
  /** Emit a CSV download of the current page. */
  exportFileName?: string;
  toolbar?: ReactNode;
}

const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];

export const DataTable = <T,>({
  columns,
  rows,
  rowKey,
  loading,
  sort,
  onSortChange,
  pagination,
  onPageChange,
  onPerPageChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  actions,
  emptyMessage,
  showBranchColumn,
  branchIdAccessor,
  exportFileName,
  toolbar,
}: DataTableProps<T>) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const allBranches = useCompanyAuthStore((s) => s.selectedBranchId === null);
  const allowedBranches = useCompanyAuthStore((s) => s.allowedBranches);

  const resolvedColumns = useMemo<DataTableColumn<T>[]>(() => {
    // Auto-insert a Branch column when scope is "All Branches" + caller opted in.
    if (!(showBranchColumn && allBranches && branchIdAccessor)) return columns;

    const branchColumn: DataTableColumn<T> = {
      key: '__branch',
      header: t('common.branch', { defaultValue: 'Branch' }),
      render: (row) => {
        const id = branchIdAccessor(row);
        const b = allowedBranches.find((x) => x.id === id);
        if (!b) return <span className="text-text-secondary">—</span>;
        return (
          <Badge tone={b.is_main ? 'warning' : 'neutral'}>
            {language === 'ar' ? b.name_ar || b.name : b.name}
          </Badge>
        );
      },
      csv: (row) => {
        const id = branchIdAccessor(row);
        const b = allowedBranches.find((x) => x.id === id);
        return b ? (language === 'ar' ? b.name_ar || b.name : b.name) : '';
      },
    };

    return [branchColumn, ...columns];
  }, [columns, showBranchColumn, allBranches, branchIdAccessor, t, allowedBranches, language]);

  const toggleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable || !onSortChange) return;
    const nextDirection: 'asc' | 'desc' =
      sort?.column === col.key && sort.direction === 'asc' ? 'desc' : 'asc';
    onSortChange({ column: col.key, direction: nextDirection });
  };

  const handleExport = () => {
    const rowsForExport = rows;
    const header = resolvedColumns
      .map((c) => csvEscape(reactNodeToString(c.header)))
      .join(',');
    const body = rowsForExport
      .map((row) =>
        resolvedColumns
          .map((c) => {
            const val = c.csv
              ? c.csv(row)
              : reactNodeToString(
                  c.render
                    ? c.render(row)
                    : (getPath(row as Record<string, unknown>, c.key) as ReactNode),
                );
            return csvEscape(val ?? '');
          })
          .join(','),
      )
      .join('\n');
    const csv = `${header}\n${body}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFileName ?? 'export'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-card border border-border bg-bg-card">
      {(toolbar || exportFileName) ? (
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1">{toolbar}</div>
          {exportFileName ? (
            <Button
              variant="outline"
              size="sm"
              icon={<Download className="h-4 w-4" />}
              onClick={handleExport}
              disabled={rows.length === 0 || loading}
            >
              CSV
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg-secondary text-xs uppercase text-text-secondary">
            <tr>
              {resolvedColumns.map((col) => {
                const active = sort?.column === col.key;
                const SortIcon = !active ? ArrowUpDown : sort?.direction === 'asc' ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={col.key}
                    className={cn(
                      'px-4 py-2 font-medium',
                      alignmentClass(col.align),
                      col.hideOnMobile && 'hidden md:table-cell',
                    )}
                    style={col.width ? { width: col.width } : undefined}
                    aria-sort={
                      active
                        ? sort?.direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : col.sortable
                          ? 'none'
                          : undefined
                    }
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col)}
                        className="inline-flex items-center gap-1 font-medium uppercase text-text-secondary transition hover:text-text-primary"
                      >
                        {col.header}
                        <SortIcon className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
              {actions ? (
                <th className="w-0 px-4 py-2 text-end" aria-label={t('common.actions')} />
              ) : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: Math.max(3, (pagination?.per_page ?? 5) / 2) }).map((_, i) => (
                <SkeletonRow key={i} columnCount={resolvedColumns.length + (actions ? 1 : 0)} />
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={resolvedColumns.length + (actions ? 1 : 0)}
                  className="px-4 py-16 text-center text-text-secondary"
                >
                  {emptyMessage ?? t('common.no_data')}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={rowKey(row)} className="border-t border-border hover:bg-bg-secondary/40">
                  {resolvedColumns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-2',
                        alignmentClass(col.align),
                        col.hideOnMobile && 'hidden md:table-cell',
                        col.numeric && 'tabular-nums',
                      )}
                      dir={col.numeric ? 'ltr' : undefined}
                    >
                      {col.render
                        ? col.render(row)
                        : ((getPath(row as Record<string, unknown>, col.key) as ReactNode) ??
                          '—')}
                    </td>
                  ))}
                  {actions ? (
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-end gap-1">{actions(row)}</div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.last_page > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <div className="flex items-center gap-3">
            {onPerPageChange ? (
              <label className="flex items-center gap-2 text-xs text-text-secondary">
                <span>Rows</span>
                <select
                  className="h-8 rounded-md border border-border bg-bg-primary px-2 text-xs"
                  value={pagination.per_page}
                  onChange={(e) => onPerPageChange(Number(e.target.value))}
                >
                  {pageSizeOptions.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div className="text-xs text-text-secondary">
              {pagination.from ?? 0}–{pagination.to ?? 0} / {pagination.total}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.current_page <= 1}
              onClick={() => onPageChange?.(pagination.current_page - 1)}
              icon={<ChevronLeft className="h-4 w-4 rtl:rotate-180" />}
            >
              {Math.max(1, pagination.current_page - 1)}
            </Button>
            <span className="px-3 text-sm font-medium tabular-nums">
              {pagination.current_page}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.current_page >= pagination.last_page}
              onClick={() => onPageChange?.(pagination.current_page + 1)}
            >
              {Math.min(pagination.last_page, pagination.current_page + 1)}
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

const alignmentClass = (align?: DataTableColumn<unknown>['align']): string => {
  if (align === 'end') return 'text-end';
  if (align === 'center') return 'text-center';
  return 'text-start';
};

const SkeletonRow = ({ columnCount }: { columnCount: number }) => (
  <tr className="border-t border-border">
    {Array.from({ length: columnCount }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-3 w-full max-w-[180px] animate-pulse rounded bg-bg-secondary" />
      </td>
    ))}
  </tr>
);

const getPath = (obj: Record<string, unknown>, path: string): unknown => {
  const parts = path.split('.');
  let cursor: unknown = obj;
  for (const p of parts) {
    if (cursor && typeof cursor === 'object' && p in (cursor as Record<string, unknown>)) {
      cursor = (cursor as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return cursor;
};

const reactNodeToString = (node: ReactNode): string => {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  // We don't walk arbitrary React trees — callers with complex renders
  // should supply a `csv` function on the column for a clean export.
  return '';
};

const csvEscape = (value: string | number | null | undefined): string => {
  const s = value == null ? '' : String(value);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};
