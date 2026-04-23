import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import { CenteredSpinner } from '../../../components/ui/Spinner';

export const CompanyRoute = () => {
  const location = useLocation();
  const status = useCompanyAuthStore((s) => s.status);
  const token = useCompanyAuthStore((s) => s.token);
  const hydrate = useCompanyAuthStore((s) => s.hydrate);

  useEffect(() => {
    if (status === 'idle') {
      void hydrate();
    }
  }, [status, hydrate]);

  if (status === 'idle' || status === 'checking') {
    return <CenteredSpinner />;
  }

  if (!token || status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
};
