import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Search, X } from 'lucide-react';

import { cn } from '../../utils/cn';

export interface SearchSelectOption {
  value: string;
  label: string;
  /** Searched alongside `label` but never rendered. */
  keywords?: string;
  hint?: string;
}

interface Props {
  value: string | null;
  onChange: (value: string | null) => void;
  options: SearchSelectOption[];
  placeholder?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  error?: string;
}

/**
 * Accessible combobox-style select with fuzzy search + keyboard nav.
 * Use anywhere a native <select> choice list grows unwieldy (customers,
 * products, accounts). Falls back to `native` Select for short lists.
 */
export const SearchSelect = ({
  value, onChange, options, placeholder, label, required,
  disabled, clearable = true, className, error,
}: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => options.find((o) => o.value === value), [options, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) =>
      o.label.toLowerCase().includes(q) || (o.keywords ?? '').toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => { setActive(0); }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [open]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setQuery('');
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && filtered[active]) { e.preventDefault(); pick(filtered[active].value); }
    else if (e.key === 'Escape') { setOpen(false); }
  };

  return (
    <div className={cn('space-y-1', className)} ref={boxRef}>
      {label ? (
        <label className="block text-sm font-medium text-text-primary">
          {label}{required ? <span className="ms-1 text-accent-danger">*</span> : null}
        </label>
      ) : null}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-10 w-full items-center gap-2 rounded-lg border bg-bg-primary px-3 text-sm transition',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
          disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-border-strong',
          error ? 'border-accent-danger' : 'border-border',
        )}
      >
        <span className={cn('flex-1 truncate text-start', !selected && 'text-text-secondary')}>
          {selected?.label ?? placeholder ?? t('common.select_placeholder', { defaultValue: 'Select…' })}
        </span>
        {clearable && selected ? (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => { e.stopPropagation(); onChange(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(null); } }}
            className="cursor-pointer rounded hover:bg-bg-muted"
            aria-label={t('common.clear', { defaultValue: 'Clear' })}
          >
            <X className="h-3.5 w-3.5 text-text-secondary" />
          </span>
        ) : null}
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-text-secondary transition', open && 'rotate-180')} />
      </button>

      {open ? (
        <div className="absolute z-30 mt-1 w-full min-w-[16rem] max-w-md rounded-lg border border-border bg-bg-card shadow-lg">
          <div className="relative border-b border-border">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKey}
              placeholder={t('common.search')}
              className="h-10 w-full bg-transparent ps-9 pe-3 text-sm text-text-primary outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-60 overflow-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-text-secondary">{t('common.no_data')}</li>
            ) : filtered.map((o, i) => {
              const isActive = i === active;
              const isSelected = o.value === value;
              return (
                <li
                  key={o.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o.value)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm',
                    isActive && 'bg-bg-secondary',
                    isSelected && 'font-medium',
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
      {error ? <p className="text-xs text-accent-danger">{error}</p> : null}
    </div>
  );
};
