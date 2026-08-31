import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { LogoMark } from '@/components/brand/logo';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Permissoes exigidas para ver a rota. */
  permissions?: string | string[];
  mode?: 'all' | 'any';
}

/**
 * Porteiro das rotas do painel.
 *
 * Importante: isto e conveniencia de interface, nao seguranca. Quem realmente
 * autoriza e a API — o guard de permissoes do backend valida toda requisicao.
 */
export function ProtectedRoute({ children, permissions, mode = 'all' }: ProtectedRouteProps) {
  const status = useAuthStore((state) => state.status);
  const can = useAuthStore((state) => state.can);
  const location = useLocation();

  if (status === 'loading') return <FullScreenLoader />;

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (permissions && !can(permissions, mode)) {
    return <AccessDenied />;
  }

  return <>{children}</>;
}

export function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <LogoMark className="size-12 animate-pulse" />
      <span className="sr-only">Carregando</span>
    </div>
  );
}

function AccessDenied() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <Alert variant="warning" className="max-w-md">
        <ShieldAlert />
        <AlertTitle>Acesso restrito</AlertTitle>
        <AlertDescription>
          Voce nao tem permissao para ver esta area. Se precisar acessa-la, fale com um
          administrador do clube.
        </AlertDescription>
      </Alert>
    </div>
  );
}
