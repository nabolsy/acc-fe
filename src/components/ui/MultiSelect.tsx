import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '../../utils/cn';

interface Option<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface MultiSelectProps<T extends string> {
  label?: string;
  options: Option<T>[];
  value: T[];
  onChange: (next: T[]) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  className?: string;
}

/**
 * Chip-based multi-select. Used for branch assignments, tag pickers, etc.
 * Keeps the API tiny: controlled value + onChange.
 */
export const MultiSelect = <T extends string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  required,
  error,
  className,
}: MultiSelectProps<T>) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (v: T) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  const remove = (v: T) => onChange(value.filter((x) => x !== v));

  const selectedOptions = options.filter((o) => value.includes(o.value));

  return (
    <div className={cn('space-y-1', className)} ref={rootRef}>
      {label ? (
        <label className="block text-sm font-medium text-text-primary">
          {label}
          {required ? <span className="ms-1 text-accent-danger">*</span> : null}
        </label>
      ) : null}

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={cn(
            'flex min-h-10 w-full flex-wrap items-center gap-1 rounded-lg border bg-bg-primary px-2 py-1.5 text-sm',
            'text-start text-text-primary transition focus-visible:outline-none focus-visible:ring-2',
            'focus-visible:ring-accent-primary focus-visible:ring-offset-1 focus-visible:ring-offset-bg-primary',
            error
              ? 'border-accent-danger focus-visible:ring-accent-danger'
              : 'border-border hover:border-border-strong',
          )}
        >
          {selectedOptions.length === 0 ? (
            <span className="px-1 text-text-secondary">{placeholder ?? 'Select…'}</span>
          ) : (
            selectedOptions.map((o) => (
              <span
                key={o.value}
                className="inline-flex items-center gap-1 rounded-full bg-accent-primary/10 px-2 py-0.5 text-xs text-accent-primary"
              >
                {o.label}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(o.value);
                  }}
                  aria-label={`Remove ${o.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))
          )}
          <ChevronDown
            className={cn(
              'ms-auto h-4 w-4 shrink-0 text-text-secondary transition',
              open && 'rotate-180',
            )}
          />
        </button>

        {open ? (
          <div
            role="listbox"
            className={cn(
              'absolute inset-x-0 top-[calc(100%+4px)] z-20 max-h-64 overflow-y-auto',
              'rounded-lg border border-border bg-bg-card py-1 shadow-lg',
            )}
          >
            {options.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs text-text-secondary">No options</div>
            ) : (
              options.map((opt) => {
                const active = value.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    role="option"
                    aria-selected={active}
                    type="button"
                    onClick={() => toggle(opt.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-3 py-1.5 text-sm text-start transition',
                      active
                        ? 'bg-accent-primary/10 text-accent-primary'
                        : 'text-text-primary hover:bg-bg-secondary',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.description ? (
                        <span className="block truncate text-xs text-text-secondary">
                          {opt.description}
                        </span>
                      ) : null}
                    </span>
                    {active ? <Check className="h-4 w-4" /> : null}
                  </button>
                );
              })
            )}
          </div>
        ) : null}
      </div>

      {error ? <p className="text-xs text-accent-danger">{error}</p> : null}
    </div>
  );
};
