import { Fragment, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { cn } from '../../utils/cn';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
  /** Map path segment → i18n key or literal label. Keys win over auto-titleising. */
  labelMap?: Record<string, string>;
}

/**
 * Auto-derives a breadcrumb trail from the current pathname unless `items`
 * is provided explicitly. RTL-aware separator: uses > in LTR and < in RTL.
 */
export const Breadcrumbs = ({ items, labelMap }: BreadcrumbsProps) => {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const location = useLocation();

  const trail = useMemo<BreadcrumbItem[]>(() => {
    if (items) return items;
    const segments = location.pathname.split('/').filter(Boolean);
    return segments.map((seg, idx) => {
      const to = '/' + segments.slice(0, idx + 1).join('/');
      const mapped = labelMap?.[seg] ?? `erp.nav.${seg}`;
      // Fallback: titleise the segment if no translation exists.
      const translated = t(mapped, { defaultValue: '' });
      const label = translated || seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      return { label, to };
    });
  }, [items, labelMap, location.pathname, t]);

  if (trail.length === 0) return null;

  const Separator = direction === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
      {trail.map((item, idx) => {
        const isLast = idx === trail.length - 1;
        return (
          <Fragment key={`${item.to ?? ''}-${idx}`}>
            {idx > 0 ? (
              <Separator className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
            ) : null}
            {isLast || !item.to ? (
              <span className={cn('truncate', isLast ? 'text-text-primary' : 'text-text-secondary')}>
                {item.label}
              </span>
            ) : (
              <Link to={item.to} className="truncate text-text-secondary transition hover:text-text-primary">
                {item.label}
              </Link>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
};
