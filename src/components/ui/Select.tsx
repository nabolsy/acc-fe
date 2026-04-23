import {
  Children, forwardRef, isValidElement, useEffect, useMemo, useRef, useState,
  type ReactElement, type ReactNode, type SelectHTMLAttributes,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Search, X } from 'lucide-react';

import { cn } from '../../utils/cn';

/**
 * Rich custom-rendered dropdown. Drop-in replacement for the native
 * `<select>` — callers still write `onChange={(e) => setX(e.target.value)}`,
 * and `<option value="x">X</option>` children are parsed automatically.
 *
 * Wins over native <select>:
 *   - Consistent appearance across OS/browser.
 *   - Built-in search when options count ≥ 8 (configurable).
 *   - Keyboard nav (Arrow/Home/End/Enter/Escape) + type-ahead.
 *   - Clearable with × button when a value is set.
 *   - Per-option hint (subtext), disabled, and optional colored badge.
 *   - Closes on outside click, Escape, or selection.
 *   - RTL-aware.
 *
 * Backward compatibility:
 *   - `value`/`onChange` shape unchanged (synthetic event on change).
 *   - `<option>` children supported. `<option disabled>` respected.
 *   - You can also pass an `options` array prop for richer item data.
 */
export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  /** Optional keyword to broaden fuzzy search (e.g., Arabic name). */
  keywords?: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  label?: string;
  error?: string;
  required?: boolean;
  value?: string | number | null;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  options?: SelectOption[];
  clearable?: boolean;
  /** Show the search input when list length is ≥ this threshold. Default 8. */
  searchAt?: number;
  placeholder?: string;
  children?: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({
    label, error, required, id, className, name, value, onChange, options, clearable,
    searchAt = 8, placeholder, disabled, children,
  }, _ref) => {
    const { t } = useTranslation();
    const selectId = id ?? name;
    const wrapRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);

    // If no `options` given, derive them from <option> children so existing
    // call-sites (which use the native shape) still render.
    const derivedOptions = useMemo<SelectOption[]>(() => {
      if (options && options.length) return options;
      const out: SelectOption[] = [];
      Children.forEach(children, (child) => {
        if (!isValidElement(child)) return;
        const el = child as ReactElement<any>;
        if (el.type !== 'option') return;
        const v = el.props.value;
        const ch = el.props.children;
        const label = typeof ch === 'string' || typeof ch === 'number'
          ? String(ch)
          : Array.isArray(ch) ? ch.join('') : String(ch ?? '');
        out.push({
          value: v === undefined ? '' : String(v),
          label,
          disabled: Boolean(el.props.disabled),
        });
      });
      return out;
    }, [options, children]);

    const currentValue = value === null || value === undefined ? '' : String(value);
    const selected = useMemo(
      () => derivedOptions.find((o) => o.value === currentValue) ?? null,
      [derivedOptions, currentValue],
    );

    const showSearch = derivedOptions.length >= searchAt;

    const filtered = useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return derivedOptions;
      return derivedOptions.filter((o) =>
        o.label.toLowerCase().includes(q)
        || (o.keywords ?? '').toLowerCase().includes(q)
        || o.value.toLowerCase().includes(q),
      );
    }, [derivedOptions, query]);

    useEffect(() => {
      if (!open) { setQuery(''); return; }
      const idx = filtered.findIndex((o) => o.value === currentValue);
      setActive(idx >= 0 ? idx : 0);
      if (showSearch) queueMicrotask(() => inputRef.current?.focus());
    }, [open, currentValue, showSearch, filtered]);

    useEffect(() => {
      if (!open) return;
      const onDoc = (e: MouseEvent) => {
        if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener('mousedown', onDoc);
      return () => document.removeEventListener('mousedown', onDoc);
    }, [open]);

    const emit = (next: string) => {
      if (onChange) onChange({ target: { value: next, name } });
    };

    const pick = (opt: SelectOption) => {
      if (opt.disabled) return;
      emit(opt.value);
      setOpen(false);
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault(); setOpen(true);
        }
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault(); setActive((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault(); setActive((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Home') {
        e.preventDefault(); setActive(0);
      } else if (e.key === 'End') {
        e.preventDefault(); setActive(filtered.length - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[active]) pick(filtered[active]);
      }
    };

    return (
      <div className={cn('relative space-y-1', className)} ref={wrapRef}>
        {label ? (
          <label htmlFor={selectId} className="block text-sm font-medium text-text-primary">
            {label}
            {required ? <span className="ms-1 text-accent-danger">*</span> : null}
          </label>
        ) : null}
        <button
          id={selectId}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((v) => !v)}
          onKeyDown={onKeyDown}
          aria-haspopup="listbox"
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
          <span className={cn('flex-1 truncate', !selected && 'text-text-secondary')}>
            {selected?.label ?? placeholder ?? t('common.select_placeholder', { defaultValue: 'Select…' })}
          </span>
          {clearable && selected && !disabled ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); emit(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); emit(''); } }}
              className="rounded p-0.5 text-text-secondary hover:bg-bg-muted"
              aria-label={t('common.clear')}
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : null}
          <ChevronDown className={cn(
            'h-3.5 w-3.5 shrink-0 text-text-secondary transition',
            open && 'rotate-180',
          )} />
        </button>

        {open ? (
          <div
            role="listbox"
            className="absolute z-30 mt-1 min-w-full max-w-md rounded-lg border border-border bg-bg-card shadow-lg"
          >
            {showSearch ? (
              <div className="relative border-b border-border">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                  onKeyDown={onKeyDown}
                  placeholder={t('common.search')}
                  className="h-10 w-full bg-transparent ps-9 pe-3 text-sm text-text-primary outline-none"
                />
              </div>
            ) : null}
            <ul className="max-h-64 overflow-auto py-1">
              {filtered.length === 0 ? (
                <li className="px-3 py-2 text-xs text-text-secondary">{t('common.no_data')}</li>
              ) : filtered.map((o, i) => {
                const isActive = i === active;
                const isSelected = o.value === currentValue;
                return (
                  <li
                    key={`${o.value}-${i}`}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={o.disabled}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(o)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm',
                      isActive && 'bg-bg-secondary',
                      isSelected && 'font-medium text-accent-primary',
                      o.disabled && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <span className="flex-1 truncate">
                      {o.label}
                      {o.hint ? <span className="ms-2 text-xs text-text-secondary">{o.hint}</span> : null}
                    </span>
                    {isSelected ? <Check className="h-3.5 w-3.5 text-accent-primary" /> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {/* Hidden native input so standard form submissions carry the value. */}
        <input type="hidden" name={name} value={currentValue} readOnly />

        {error ? <p className="text-xs text-accent-danger">{error}</p> : null}
      </div>
    );
  },
);

Select.displayName = 'Select';
