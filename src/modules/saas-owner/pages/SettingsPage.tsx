import { useTranslation } from 'react-i18next';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';

export const SettingsPage = () => {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('saas.nav.settings')}</h1>
      <Card>
        <CardHeader title={t('saas.nav.settings')} subtitle="Coming in a later phase." />
        <CardBody>
          <p className="text-sm text-text-secondary">
            Platform-level configuration (billing plan catalog, branding, email templates) will land here.
          </p>
        </CardBody>
      </Card>
    </div>
  );
};
