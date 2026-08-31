import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/app-shell';
import { LoginPage } from '@/features/auth/login-page';
import { DashboardPage } from '@/features/dashboard/dashboard-page';
import { ProtectedRoute } from '@/routes/protected-route';
import { useAuthStore } from '@/stores/auth.store';

export function App() {
  const bootstrap = useAuthStore((state) => state.bootstrap);

  // Restaura a sessao a partir do token salvo antes de renderizar as rotas
  // protegidas — evita o "flash" da tela de login em quem ja esta logado.
  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute permissions="dashboard:visualizar">
              <DashboardPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
