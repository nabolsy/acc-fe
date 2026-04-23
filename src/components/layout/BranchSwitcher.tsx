import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronDown, Star } from 'lucide-react';

import { useCompanyAuthStore } from '../../store/companyAuthStore';
import { useLanguage } from '../../contexts/LanguageContext';
import { cn } from '../../utils/cn';

export const BranchSwitcher = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = useCompanyAuthStore((s) => s.selectedBranchId);
  const allowed = useCompanyAuthStore((s) => s.allowedBranches);
  const switchBranch = useCompanyAuthStore((s) => s.switchBranch);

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

  const currentBranch = allowed.find((b) => b.id === selected);
  const currentLabel = currentBranch
    ? language === 'ar'
      ? currentBranch.name_ar || currentBranch.name
      : currentBranch.name
    : t('common.all_branches');

  const handleSelect = async (branchId: string | null) => {
    setOpen(false);
    if (branchId === selected) return;
    setSwitching(true);
    try {
      await switchBranch(branchId);
      // Everything tenant-scoped must re-fetch under the new branch context.
      await queryClient.invalidateQueries();
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={switching}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-lg border border-white/10',
          'bg-white/5 px-3 py-2 text-start text-sm text-white transition',
          'hover:bg-white/10 disabled:opacity-50',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Building2 className="h-4 w-4 shrink-0" />
          <span className="truncate">{currentLabel}</span>
        </span>
        <ChevronDown className={cn('h-4 w-4 transition', open && 'rotate-180')} />
      </button>

      {open ? (
        <div
          className={cn(
            'absolute inset-x-0 top-[calc(100%+4px)] z-20 overflow-hidden',
            'rounded-lg border border-border bg-bg-card text-sm text-text-primary shadow-lg',
          )}
        >
          <BranchOption
            label={t('common.all_branches')}
            active={selected === null}
            onSelect={() => handleSelect(null)}
          />
          <div className="my-0 h-px bg-border" />
          {allowed.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-text-secondary">
              {t('common.no_data')}
            </div>
          ) : (
            allowed.map((b) => (
              <BranchOption
                key={b.id}
                label={language === 'ar' ? b.name_ar || b.name : b.name}
                active={selected === b.id}
                isMain={b.is_main}
                onSelect={() => handleSelect(b.id)}
              />
            ))
          )}
        </div>
      ) : null}
    </div>
  );
};

const BranchOption = ({
  label,
  active,
  isMain,
  onSelect,
}: {
  label: string;
  active: boolean;
  isMain?: boolean;
  onSelect: () => void;
}) => (
  <button
    type="button"
    onClick={onSelect}
    className={cn(
      'flex w-full items-center justify-between gap-2 px-3 py-2 text-start transition',
      active ? 'bg-accent-primary/10 text-accent-primary' : 'hover:bg-bg-secondary',
    )}
  >
    <span className="flex items-center gap-2 truncate">
      {isMain ? <Star className="h-3 w-3 fill-accent-warning text-accent-warning" /> : null}
      <span className="truncate">{label}</span>
    </span>
    {active ? <Check className="h-4 w-4" /> : null}
  </button>
);
