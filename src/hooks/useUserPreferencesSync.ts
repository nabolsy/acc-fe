import { useEffect, useRef } from 'react';
import { useCompanyAuthStore } from '../store/companyAuthStore';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';

/**
 * Applies the authenticated user's `preferred_theme` and `preferred_language`
 * exactly once per user identity — on first login and on page hydrate. After
 * that, the user can freely override via the topbar toggles without us fighting
 * them on every render.
 *
 * The dependency tracked is the user id, so:
 *   - First login → preferences applied.
 *   - Toggle theme in-session → no override on the next render.
 *   - Logout + login again (or different user) → preferences re-applied.
 */
export const useUserPreferencesSync = () => {
  const user = useCompanyAuthStore((s) => s.user);
  const { setTheme } = useTheme();
  const { setLanguage } = useLanguage();
  const appliedForUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      appliedForUserId.current = null;
      return;
    }
    if (appliedForUserId.current === user.id) return;

    setTheme(user.preferred_theme);
    setLanguage(user.preferred_language);
    appliedForUserId.current = user.id;
  }, [user, setTheme, setLanguage]);
};
