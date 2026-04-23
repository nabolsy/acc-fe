import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Select } from './Select';
import { useCompanyAuthStore } from '../../store/companyAuthStore';
import { useLanguage } from '../../contexts/LanguageContext';

interface BranchFilterProps {
  /** Controlled value — the currently selected branch filter (empty string = all). */
  value: string | '';
  onChange: (value: string | '') => void;
  label?: string;
}

/**
 * Conditional filter dropdown that only appears when the global
 * branch switcher is set to "All Branches" (selectedBranchId === null).
 * If the user has already narrowed the scope to a specific branch,
 * showing a per-page branch filter would be redundant — so this
 * component simply renders nothing in that case.
 */
export const BranchFilter = ({ value, onChange, label }: BranchFilterProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const allBranches = useCompanyAuthStore((s) => s.selectedBranchId === null);
  const allowed = useCompanyAuthStore((s) => s.allowedBranches);

  const options = useMemo(
    () =>
      allowed.map((b) => ({
        value: b.id,
        label: language === 'ar' ? b.name_ar || b.name : b.name,
      })),
    [allowed, language],
  );

  if (!allBranches) return null;

  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label ?? t('common.all_branches')}
    >
      <option value="">{t('common.all_branches')}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
};
