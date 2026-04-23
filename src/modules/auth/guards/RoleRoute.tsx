import { Navigate, Outlet } from 'react-router-dom';
import { useCompanyAuthStore } from '../../../store/companyAuthStore';
import type { UserRole } from '../types';

interface RoleRouteProps {
  roles: UserRole[];
  redirectTo?: string;
}

export const RoleRoute = ({ roles, redirectTo = '/dashboard' }: RoleRouteProps) => {
  const user = useCompanyAuthStore((s) => s.user);
  if (!user || !roles.includes(user.role)) {
    return <Navigate to={redirectTo} replace />;
  }
  return <Outlet />;
};
