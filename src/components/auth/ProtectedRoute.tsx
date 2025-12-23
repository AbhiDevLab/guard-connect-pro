import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'client' | 'guard' | 'admin';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // If a specific role is required and user doesn't have it, redirect to their dashboard
  if (requiredRole && role !== requiredRole) {
    if (role === 'client') {
      return <Navigate to="/client" replace />;
    } else if (role === 'guard') {
      return <Navigate to="/guard" replace />;
    } else if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    // If no role assigned yet, redirect to auth
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}