import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronDown, X } from 'lucide-react';

import { cn } from '../../utils/cn';
import { DateInput } from './DateInput';
import { Button } from './Button';

export interface DateRange {
  from?: string | null;
  to?: string | null;
}

interface Preset {
  key: string;
  labelKey: string;
  range: () => DateRange;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

const todayRange = (): DateRange => {
  const d = new Date();
  return { from: iso(d), to: iso(d) };
};

const last7 = (): DateRange => {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 6);
  return { from: iso(from), to: iso(to) };
};

const last30 = (): DateRange => {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 29);
  return { from: iso(from), to: iso(to) };
};

const thisMonth = (): DateRange => {
  const d = new Date();
  const from = new Date(d.getFullYear(), d.getMonth(), 1);
  const to = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { from: iso(from), to: iso(to) };
};

const lastMonth = (): DateRange => {
  const d = new Date();
  const from = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  const to = new Date(d.getFullYear(), d.getMonth(), 0);
  return { from: iso(from), to: iso(to) };
};

const thisYear = (): DateRange => {
  const d = new Date();
  return {
    from: iso(new Date(d.getFullYear(), 0, 1)),
    to: iso(new Date(d.getFullYear(), 11, 31)),
  };
};

const PRESETS: Preset[] = [
  { key: 'today', labelKey: 'common.date.today', range: todayRange },
  { key: 'last_7', labelKey: 'common.date.last_7', range: last7 },
  { key: 'last_30', labelKey: 'common.date.last_30', range: last30 },
  { key: 'this_month', labelKey: 'common.date.this_month', range: thisMonth },
  { key: 'last_month', labelKey: 'common.date.last_month', range: lastMonth },
  { key: 'this_year', labelKey: 'common.date.this_year', range: thisYear },
];

interface Props {
  value: DateRange;
  onChange: (next: DateRange) => void;
  label?: string;
  className?: string;
  align?: 'start' | 'end';
}

/**
 * Dropdown button that reveals preset ranges + from/to inputs.
 * Emits `{from, to}` on Apply. `from`/`to` are inclusive ISO dates.
 */
export const DateRangeFilter = ({ value, onChange, label, className, align = 'start' }: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setDraft(value); }, [value.from, value.to]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const display = value.from && value.to
    ? `${value.from} → ${value.to}`
    : value.from
      ? `${value.from} →`
      : value.to
        ? `→ ${value.to}`
        : t('common.date.any');

  const hasValue = !!(value.from || value.to);

  return (
    <div className={cn('relative', className)} ref={ref}>
      {label ? <label className="mb-1 block text-xs text-text-secondary">{label}</label> : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-10 w-full items-center gap-2 rounded-lg border border-border bg-bg-primary px-3 text-sm transition',
          'hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
        )}
      >
        <Calendar className="h-4 w-4 shrink-0 text-text-secondary" />
        <span className={cn('flex-1 truncate text-start', !hasValue && 'text-text-secondary')}>{display}</span>
        {hasValue ? (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => { e.stopPropagation(); onChange({ from: null, to: null }); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange({ from: null, to: null }); } }}
            className="cursor-pointer rounded hover:bg-bg-muted"
            aria-label={t('common.date.clear')}
          >
            <X className="h-3.5 w-3.5 text-text-secondary" />
          </span>
        ) : null}
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-text-secondary transition', open && 'rotate-180')} />
      </button>

      {open ? (
        <div className={cn(
          'absolute top-[calc(100%+4px)] z-30 w-80 rounded-lg border border-border bg-bg-card p-3 shadow-lg',
          align === 'end' ? 'end-0' : 'start-0',
        )}>
          <div className="mb-3 grid grid-cols-3 gap-1 text-xs">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => { const r = p.range(); setDraft(r); }}
                className="rounded-md border border-border px-2 py-1 text-start transition hover:bg-bg-muted"
              >
                {t(p.labelKey, { defaultValue: p.key })}
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <DateInput
              value={draft.from ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value || null }))}
              aria-label={t('common.date.from')}
            />
            <DateInput
              value={draft.to ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value || null }))}
              aria-label={t('common.date.to')}
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => { setDraft({ from: null, to: null }); onChange({ from: null, to: null }); setOpen(false); }}>
              {t('common.date.clear')}
            </Button>
            <Button size="sm" onClick={() => { onChange(draft); setOpen(false); }}>
              {t('common.date.apply')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
