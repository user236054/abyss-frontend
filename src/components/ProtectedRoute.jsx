import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { LoadingMessage } from './StatusMessage.jsx';

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingMessage>Vérification du sceau…</LoadingMessage>;

  if (!isAuthenticated) {
    return <Navigate to="/obole" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
