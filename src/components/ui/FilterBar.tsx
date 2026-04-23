import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { BranchFilter } from './BranchFilter';
import { DateRangeFilter, type DateRange } from './DateRangeFilter';
import { Button } from './Button';

/**
 * Dense filter bar used by list pages, reports, and the homepage.
 *
 * Every filter is opt-in — pages only pass the pieces they need. The bar
 * itself is just layout + a shared "reset" affordance. Each child filter
 * owns its own state via the `value`/`onChange` contract, so this stays
 * stateless and re-orderable.
 *
 * Example:
 *   <FilterBar
 *     dateRange={{ value: range, onChange: setRange }}
 *     branch={{ value: branchId, onChange: setBranchId }}
 *     extras={<Select value={status} ...>{...}</Select>}
 *     onReset={() => { setRange({}); setBranchId(null); setStatus(''); }}
 *   />
 */
export interface FilterBarProps {
  dateRange?: {
    value: DateRange;
    onChange: (r: DateRange) => void;
    label?: string;
  };
  branch?: {
    value: string | '';
    onChange: (id: string | '') => void;
  };
  extras?: ReactNode;
  onReset?: () => void;
  className?: string;
}

export const FilterBar = ({ dateRange, branch, extras, onReset, className }: FilterBarProps) => {
  const { t } = useTranslation();

  return (
    <div className={`flex flex-wrap items-end gap-2 rounded-md border border-border bg-bg-muted/10 p-3 ${className ?? ''}`}>
      {dateRange ? (
        <DateRangeFilter
          value={dateRange.value}
          onChange={dateRange.onChange}
          label={dateRange.label ?? t('common.date.from')}
        />
      ) : null}

      {branch ? (
        <BranchFilter value={branch.value} onChange={branch.onChange} />
      ) : null}

      {extras}

      {onReset ? (
        <Button variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}
          onClick={onReset} className="ms-auto">
          {t('common.clear')}
        </Button>
      ) : null}
    </div>
  );
};
