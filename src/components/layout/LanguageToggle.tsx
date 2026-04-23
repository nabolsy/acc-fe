import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { useLanguage } from '../../contexts/LanguageContext';

export const LanguageToggle = () => {
  const { language, toggleLanguage } = useLanguage();
  const { t } = useTranslation();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleLanguage}
      aria-label={t('app.toggle_language')}
      icon={<Languages className="h-4 w-4" />}
    >
      {language === 'ar' ? 'EN' : 'ع'}
    </Button>
  );
};
