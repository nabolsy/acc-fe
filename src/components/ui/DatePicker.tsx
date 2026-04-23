import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type InputHTMLAttributes, type KeyboardEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

import { cn } from '../../utils/cn';
import { useLanguage } from '../../contexts/LanguageContext';

/**
 * A custom calendar-popup date input. Drop-in replacement for the native
 * `<input type="date">` — still emits synthetic-event onChange calls of
 * the shape `{ target: { value, name } }` so existing callers that do
 * `onChange={(e) => setX(e.target.value)}` keep working without edits.
 *
 * Features beyond native:
 *   - month + year dropdowns for jump navigation
 *   - "Today" quick button
 *   - optional clear (×) button when a value is set
 *   - Arrow-key navigation inside the popup, Escape to close
 *   - Sunday-start week (matches EG/SA/AE convention)
 *   - RTL-aware button order
 *   - Localized month & weekday labels via `toLocaleString`
 *
 * Value format is always ISO `yyyy-mm-dd` so it round-trips through the
 * backend APIs unchanged.
 */
export interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> {
  label?: string;
  error?: string;
  required?: boolean;
  value?: string | null;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  min?: string;
  max?: string;
  clearable?: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (v?: string | null): Date | null => {
  if (!v) return null;
  const [y, m, d] = v.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return isNaN(dt.getTime()) ? null : dt;
};
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({
    label, error, required, id, className, name, value, onChange, min, max,
    clearable = true, disabled, placeholder, ...rest
  }, _ref) => {
    const { t } = useTranslation();
    const { language } = useLanguage();
    const locale = language === 'ar' ? 'ar-EG' : 'en-US';

    const inputId = id ?? name;
    const wrapRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    const selected = useMemo(() => parseISO(value ?? null), [value]);
    const today = useMemo(() => {
      const n = new Date();
      return new Date(n.getFullYear(), n.getMonth(), n.getDate());
    }, []);
    const minDate = useMemo(() => parseISO(min ?? null), [min]);
    const maxDate = useMemo(() => parseISO(max ?? null), [max]);

    // The calendar cursor — which month is shown in the popup.
    const [cursor, setCursor] = useState<Date>(() => {
      const base = selected ?? today;
      return new Date(base.getFullYear(), base.getMonth(), 1);
    });
    useEffect(() => {
      if (open && selected) setCursor(new Date(selected.getFullYear(), selected.getMonth(), 1));
      else if (open && !selected) setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Close on outside click.
    useEffect(() => {
      if (!open) return;
      const onDoc = (e: MouseEvent) => {
        if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener('mousedown', onDoc);
      return () => document.removeEventListener('mousedown', onDoc);
    }, [open]);

    const emit = useCallback((next: string) => {
      if (onChange) onChange({ target: { value: next, name } });
    }, [onChange, name]);

    const pickDate = (d: Date) => {
      if (minDate && d < minDate) return;
      if (maxDate && d > maxDate) return;
      emit(toISO(d));
      setOpen(false);
      buttonRef.current?.focus();
    };

    const clear = () => {
      emit('');
      buttonRef.current?.focus();
    };

    const monthLabels = useMemo(() => {
      const fmt = new Intl.DateTimeFormat(locale, { month: 'long' });
      return Array.from({ length: 12 }, (_, i) => fmt.format(new Date(2000, i, 1)));
    }, [locale]);

    const weekdayLabels = useMemo(() => {
      const fmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
      // Sunday = 0 start of week for EG/SA/AE markets.
      return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2017, 0, i + 1)));
    }, [locale]);

    const yearOptions = useMemo(() => {
      const start = cursor.getFullYear() - 8;
      return Array.from({ length: 17 }, (_, i) => start + i);
    }, [cursor]);

    const days = useMemo(() => buildCalendarGrid(cursor), [cursor]);

    // Keyboard navigation inside the popup.
    const onKeyDown = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); return; }
      const base = selected ?? today;
      const nav = (days: number) => {
        e.preventDefault();
        const d = new Date(base);
        d.setDate(d.getDate() + days);
        emit(toISO(d));
        setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
      };
      if (e.key === 'ArrowLeft') nav(-1);
      else if (e.key === 'ArrowRight') nav(1);
      else if (e.key === 'ArrowUp') nav(-7);
      else if (e.key === 'ArrowDown') nav(7);
      else if (e.key === 'PageUp') nav(e.shiftKey ? -365 : -30);
      else if (e.key === 'PageDown') nav(e.shiftKey ? 365 : 30);
      else if (e.key === 'Enter') setOpen(false);
    };

    const displayValue = selected
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(selected)
      : '';

    return (
      <div className={cn('relative space-y-1', className)} ref={wrapRef}>
        {label ? (
          <label htmlFor={inputId} className="block text-sm font-medium text-text-primary">
            {label}
            {required ? <span className="ms-1 text-accent-danger">*</span> : null}
          </label>
        ) : null}
        <button
          ref={buttonRef}
          id={inputId}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((v) => !v)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true); } }}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={error ? true : undefined}
          className={cn(
            'inline-flex h-10 w-full items-center gap-2 rounded-lg border bg-bg-primary px-3 text-start text-sm transition',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
            'focus-visible:ring-offset-1 focus-visible:ring-offset-bg-primary',
            disabled ? 'cursor-not-allowed opacity-60' : 'hover:border-border-strong',
            error ? 'border-accent-danger focus-visible:ring-accent-danger' : 'border-border',
          )}
        >
          <Calendar className="h-4 w-4 shrink-0 text-text-secondary" />
          <span className={cn('flex-1 truncate', !displayValue && 'text-text-secondary')}>
            {displayValue || placeholder || t('common.date.pick', { defaultValue: 'Pick a date' })}
          </span>
          {clearable && displayValue && !disabled ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); clear(); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clear(); } }}
              className="rounded p-0.5 text-text-secondary hover:bg-bg-muted"
              aria-label={t('common.clear')}
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : null}
        </button>

        {open ? (
          <div
            role="dialog"
            aria-label={label ?? t('common.date.pick')}
            onKeyDown={onKeyDown}
            className={cn(
              'absolute z-40 mt-1 w-[20rem] rounded-xl border border-border bg-bg-card p-3 shadow-xl',
              // Nudge open direction based on available viewport space.
              'start-0',
            )}
          >
            {/* Month/year nav */}
            <div className="mb-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-muted"
                aria-label={t('common.date.prev_month', { defaultValue: 'Previous month' })}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
              <select
                value={cursor.getMonth()}
                onChange={(e) => setCursor((c) => new Date(c.getFullYear(), Number(e.target.value), 1))}
                className="h-7 flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm font-medium text-text-primary hover:border-border"
              >
                {monthLabels.map((label, i) => <option key={i} value={i}>{label}</option>)}
              </select>
              <select
                value={cursor.getFullYear()}
                onChange={(e) => setCursor((c) => new Date(Number(e.target.value), c.getMonth(), 1))}
                className="h-7 rounded-md border border-transparent bg-transparent px-2 text-sm font-medium text-text-primary hover:border-border"
              >
                {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <button
                type="button"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-muted"
                aria-label={t('common.date.next_month', { defaultValue: 'Next month' })}
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[10px] uppercase tracking-wide text-text-secondary">
              {weekdayLabels.map((w, i) => <div key={i}>{w}</div>)}
            </div>

            {/* Day grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((d, i) => {
                const isCurrentMonth = d.getMonth() === cursor.getMonth();
                const isSelected = selected && sameDay(d, selected);
                const isToday = sameDay(d, today);
                const isDisabled = Boolean((minDate && d < minDate) || (maxDate && d > maxDate));
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => pickDate(d)}
                    className={cn(
                      'flex h-8 w-full items-center justify-center rounded-md text-sm transition',
                      !isCurrentMonth && 'text-text-secondary/50',
                      isSelected
                        ? 'bg-accent-primary text-white font-semibold'
                        : isToday
                          ? 'border border-accent-primary text-accent-primary'
                          : 'hover:bg-bg-muted',
                      isDisabled && 'cursor-not-allowed opacity-30 hover:bg-transparent',
                    )}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Footer: today / clear */}
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-xs">
              <button
                type="button"
                onClick={() => pickDate(today)}
                className="rounded px-2 py-1 text-accent-primary hover:bg-accent-primary/10"
              >
                {t('common.date.today')}
              </button>
              {selected ? (
                <button
                  type="button"
                  onClick={clear}
                  className="rounded px-2 py-1 text-text-secondary hover:bg-bg-muted"
                >
                  {t('common.clear')}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Hidden native input for forms that submit via standard form POST. */}
        <input type="hidden" name={name} value={value ?? ''} {...rest} />

        {error ? <p className="text-xs text-accent-danger">{error}</p> : null}
      </div>
    );
  },
);
DatePicker.displayName = 'DatePicker';

/** Build a 6x7 grid of dates for the month containing `cursor`. */
function buildCalendarGrid(cursor: Date): Date[] {
  const firstOfMonth = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  // Offset so the week starts on Sunday (getDay returns 0-6 with 0 = Sunday).
  const offset = firstOfMonth.getDay();
  const start = new Date(firstOfMonth);
  start.setDate(start.getDate() - offset);

  const out: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out.push(d);
  }
  return out;
}
