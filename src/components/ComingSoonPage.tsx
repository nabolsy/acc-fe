import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Construction } from 'lucide-react';
import { Breadcrumbs } from './ui/Breadcrumbs';
import { Card, CardBody, CardHeader } from './ui/Card';

interface ComingSoonPageProps {
  /** Phase label — e.g. "Phase 5" — shown so reviewers know where this module slots in. */
  phase?: string;
  /** Long-form description of what this module will do. */
  summary?: string;
}

/**
 * Placeholder page for module routes that are defined in the nav but not yet
 * implemented. Every future ERP module points here until its own Phase lands.
 */
export const ComingSoonPage = ({ phase, summary }: ComingSoonPageProps) => {
  const { t } = useTranslation();
  const location = useLocation();

  const title = location.pathname
    .split('/')
    .filter(Boolean)
    .slice(-1)[0]
    ?.replace(/-/g, ' ')
    ?.replace(/\b\w/g, (c) => c.toUpperCase()) ?? t('app.name');

  return (
    <div className="space-y-4">
      <Breadcrumbs />
      <Card>
        <CardHeader title={title} subtitle={phase} />
        <CardBody>
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-info/10 text-accent-info">
              <Construction className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-medium text-text-primary">
                {t('erp.coming_soon.title', { defaultValue: 'Coming soon' })}
              </div>
              <p className="mt-1 max-w-xl text-sm text-text-secondary">
                {summary ?? t('erp.coming_soon.body', {
                  defaultValue:
                    'This module is scaffolded in the navigation so you can see the final shape of the ERP. The feature ships in a later phase.',
                })}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};
