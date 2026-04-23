import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSaasAuthStore } from '../../../store/saasAuthStore';
import { CenteredSpinner } from '../../../components/ui/Spinner';

export const SaasOwnerRoute = () => {
  const location = useLocation();
  const status = useSaasAuthStore((s) => s.status);
  const token = useSaasAuthStore((s) => s.token);
  const hydrate = useSaasAuthStore((s) => s.hydrate);

  useEffect(() => {
    if (status === 'idle') {
      void hydrate();
    }
  }, [status, hydrate]);

  if (status === 'idle' || status === 'checking') {
    return <CenteredSpinner />;
  }

  if (!token || status === 'anonymous') {
    return <Navigate to="/saas/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
};
