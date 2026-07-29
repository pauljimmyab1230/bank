import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SociosPage from './pages/SociosPage';
import SocioFormPage from './pages/SocioFormPage';
import SocioDetailPage from './pages/SocioDetailPage';
import UsuariosPage from './pages/UsuariosPage';
import AportesPage from './pages/AportesPage';
import AporteFormPage from './pages/AporteFormPage';
import PrestamosPage from './pages/PrestamosPage';
import PrestamoFormPage from './pages/PrestamoFormPage';
import PrestamoDetailPage from './pages/PrestamoDetailPage';
import GastosPage from './pages/GastosPage';
import GastoFormPage from './pages/GastoFormPage';
import MovimientosPage from './pages/MovimientosPage';
import ReunionesPage from './pages/ReunionesPage';
import ReunionFormPage from './pages/ReunionFormPage';
import ReunionDetailPage from './pages/ReunionDetailPage';
import AsistenciaPage from './pages/AsistenciaPage';
import ActasPage from './pages/ActasPage';
import ActaFormPage from './pages/ActaFormPage';
import ReportesPage from './pages/ReportesPage';
import ConfiguracionPage from './pages/ConfiguracionPage';

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-soft-gradient flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }
  return user ? <Navigate to="/dashboard" replace /> : children;
};

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
        <Routes>
          <Route path="/login" element={
            <PublicRoute><LoginPage /></PublicRoute>
          } />
          <Route path="/register" element={
            <PublicRoute><RegisterPage /></PublicRoute>
          } />
          <Route path="/" element={
            <ProtectedRoute><Layout /></ProtectedRoute>
          }>
            <Route index element={<DashboardPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="socios" element={<SociosPage />} />
            <Route path="socios/nuevo" element={<SocioFormPage />} />
            <Route path="socios/:id" element={<SocioDetailPage />} />
            <Route path="socios/:id/editar" element={<SocioFormPage />} />
            <Route path="usuarios" element={<UsuariosPage />} />
            <Route path="aportes" element={<AportesPage />} />
            <Route path="aportes/nuevo" element={<AporteFormPage />} />
            <Route path="aportes/:id/editar" element={<AporteFormPage />} />
            <Route path="prestamos" element={<PrestamosPage />} />
            <Route path="prestamos/nuevo" element={<PrestamoFormPage />} />
            <Route path="prestamos/:id" element={<PrestamoDetailPage />} />
            <Route path="gastos" element={<GastosPage />} />
            <Route path="gastos/nuevo" element={<GastoFormPage />} />
            <Route path="gastos/:id/editar" element={<GastoFormPage />} />
            <Route path="movimientos" element={<MovimientosPage />} />
            <Route path="reuniones" element={<ReunionesPage />} />
            <Route path="reuniones/nueva" element={<ReunionFormPage />} />
            <Route path="reuniones/:id" element={<ReunionDetailPage />} />
            <Route path="reuniones/:id/editar" element={<ReunionFormPage />} />
            <Route path="reuniones/:id/asistencia" element={<AsistenciaPage />} />
            <Route path="actas" element={<ActasPage />} />
            <Route path="actas/nueva" element={<ActaFormPage />} />
            <Route path="actas/:id/editar" element={<ActaFormPage />} />
            <Route path="reportes" element={<ReportesPage />} />
            <Route path="configuracion" element={<ConfiguracionPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
