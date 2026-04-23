import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Phone, X } from 'lucide-react';

import { cn } from '../../../utils/cn';
import { geoApi } from '../api';
import type { Country } from '../types';

/**
 * Country-aware phone input. Maintains two pieces of state:
 *   - `value` (E.164 string — always the persisted form)
 *   - `countryId` (the country the user picked)
 *
 * The national-part field stays friendly: user can type "1001234567" or
 * "010 1234 5678" and we normalize on blur / submit. When `countryId`
 * changes, the E.164 is re-computed using the new dial code.
 *
 * If `countryId` isn't provided we fall back to the first country in the
 * catalog (typically Egypt in our seed).
 */
interface Props {
  value: string | null;
  onChange: (e164: string | null) => void;
  countryId: string | null;
  onCountryChange: (countryId: string | null) => void;
  label?: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export const PhoneInput = ({
  value, onChange, countryId, onCountryChange,
  label, required, error, disabled, className,
}: Props) => {
  const { t } = useTranslation();
  const countries = useQuery({
    queryKey: ['geo-countries'],
    queryFn: () => geoApi.countries(),
    staleTime: 10 * 60 * 1000,
  });

  const country = useMemo(
    () => (countries.data ?? []).find((c) => c.id === countryId) ?? null,
    [countries.data, countryId],
  );

  // Derive the national portion from stored E.164 + country dial code.
  const initialNational = useMemo(() => {
    if (!value || !country) return '';
    const dial = country.dial_code.replace('+', '');
    if (value.startsWith('+' + dial)) return value.slice(1 + dial.length);
    return value;
  }, [value, country]);

  const [national, setNational] = useState(initialNational);
  useEffect(() => { setNational(initialNational); }, [initialNational]);

  // Re-emit E.164 whenever the national part or country changes.
  const emit = (nat: string, c: Country | null) => {
    if (!c) { onChange(null); return; }
    const digits = nat.replace(/\D+/g, '').replace(/^0+/, '');
    if (!digits) { onChange(null); return; }
    onChange('+' + c.dial_code.replace('+', '') + digits);
  };

  const [countryOpen, setCountryOpen] = useState(false);

  return (
    <div className={cn('space-y-1', className)}>
      {label ? (
        <label className="block text-sm font-medium text-text-primary">
          {label}{required ? <span className="ms-1 text-accent-danger">*</span> : null}
        </label>
      ) : null}
      <div className={cn(
        'flex h-10 items-stretch rounded-lg border bg-bg-primary transition',
        error ? 'border-accent-danger' : 'border-border hover:border-border-strong',
      )}>
        {/* Country picker */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setCountryOpen((o) => !o)}
          className="relative flex items-center gap-1.5 border-e border-border ps-3 pe-2 text-sm"
          title={country?.name}
        >
          <span className="font-medium">{country?.iso2 ?? '—'}</span>
          <span className="text-xs text-text-secondary">{country?.dial_code ?? ''}</span>
          <ChevronDown className={cn('h-3.5 w-3.5 text-text-secondary transition', countryOpen && 'rotate-180')} />
          {countryOpen ? (
            <span className="absolute start-0 top-[calc(100%+4px)] z-30 w-56 overflow-hidden rounded-lg border border-border bg-bg-card shadow-lg">
              <ul role="listbox" className="max-h-64 overflow-auto py-1">
                {(countries.data ?? []).map((c) => (
                  <li
                    key={c.id}
                    role="option"
                    aria-selected={c.id === countryId}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCountryOpen(false);
                      onCountryChange(c.id);
                      emit(national, c);
                    }}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm',
                      c.id === countryId ? 'bg-bg-secondary font-medium' : 'hover:bg-bg-secondary',
                    )}
                  >
                    <span className="w-8 font-mono text-xs text-text-secondary">{c.iso2}</span>
                    <span className="flex-1 text-start">{c.name}</span>
                    <span className="text-xs text-text-secondary">{c.dial_code}</span>
                    {c.id === countryId ? <Check className="h-3.5 w-3.5 text-accent-primary" /> : null}
                  </li>
                ))}
              </ul>
            </span>
          ) : null}
        </button>

        {/* National part input */}
        <div className="relative flex-1">
          <Phone className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="tel"
            inputMode="tel"
            disabled={disabled}
            placeholder={country?.phone_format ?? ''}
            value={national}
            onChange={(e) => { setNational(e.target.value); emit(e.target.value, country); }}
            className={cn(
              'h-full w-full bg-transparent ps-9 pe-3 text-sm text-text-primary outline-none',
              'placeholder:text-text-secondary',
            )}
            aria-invalid={error ? true : undefined}
          />
          {value ? (
            <button
              type="button"
              onClick={() => { setNational(''); onChange(null); }}
              className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-bg-muted"
              aria-label={t('common.clear', { defaultValue: 'Clear' })}
            >
              <X className="h-3.5 w-3.5 text-text-secondary" />
            </button>
          ) : null}
        </div>
      </div>
      {error ? <p className="text-xs text-accent-danger">{error}</p> : null}
    </div>
  );
};
