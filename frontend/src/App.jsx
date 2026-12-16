// frontend/src/App.jsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/AppLayout';
import { ToastProvider } from './components/Toast';
import { LoginPage } from './pages/login/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { VoluntariosPage } from './pages/voluntarios/VoluntariosPage';
import { VoluntarioFormPage } from './pages/voluntarios/VoluntarioFormPage';
import { DoacoesPage } from './pages/doacoes/DoacoesPage';
import { DoacaoFormPage } from './pages/doacoes/DoacaoFormPage';
import { SuprimentosPage } from './pages/suprimentos/SuprimentosPage';
import { SuprimentoFormPage } from './pages/suprimentos/SuprimentoFormPage';
import { SuprimentoDetalhePage } from './pages/suprimentos/SuprimentoDetalhePage';
import { AtendimentosPage } from './pages/atendimentos/AtendimentosPage';
import { AtendimentoFormPage } from './pages/atendimentos/AtendimentoFormPage';
import { RelatoriosPage } from './pages/relatorios/RelatoriosPage';

function RotaProtegida({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <RotaProtegida>
                <AppLayout />
              </RotaProtegida>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="voluntarios" element={<VoluntariosPage />} />
            <Route path="voluntarios/novo" element={<VoluntarioFormPage />} />
            <Route path="voluntarios/:id/editar" element={<VoluntarioFormPage />} />
            <Route path="doacoes" element={<DoacoesPage />} />
            <Route path="doacoes/nova" element={<DoacaoFormPage />} />
            <Route path="suprimentos" element={<SuprimentosPage />} />
            <Route path="suprimentos/novo" element={<SuprimentoFormPage />} />
            <Route path="suprimentos/:id" element={<SuprimentoDetalhePage />} />
            <Route path="atendimentos" element={<AtendimentosPage />} />
            <Route path="atendimentos/novo" element={<AtendimentoFormPage />} />
            <Route path="atendimentos/:id/editar" element={<AtendimentoFormPage />} />
            <Route path="relatorios" element={<RelatoriosPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;