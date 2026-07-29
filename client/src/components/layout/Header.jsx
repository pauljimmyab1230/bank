import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Menu, ChevronRight, LogOut, Settings, Moon, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../NotificationBell';

const ROUTE_NAMES = {
  dashboard: 'Dashboard',
  socios: 'Socios',
  aportes: 'Aportes',
  prestamos: 'Préstamos',
  gastos: 'Gastos',
  movimientos: 'Movimientos',
  reuniones: 'Reuniones',
  actas: 'Actas',
  usuarios: 'Usuarios',
  reportes: 'Reportes',
  configuracion: 'Configuración',
  nuevo: 'Nuevo',
  nueva: 'Nueva',
  editar: 'Editar',
};

const getBreadcrumbs = (pathname) => {
  if (pathname === '/' || pathname === '/dashboard') return [{ label: 'Dashboard', path: '/dashboard' }];
  const parts = pathname.split('/').filter(Boolean);
  const crumbs = [];
  let path = '';
  parts.forEach((part, i) => {
    path += `/${part}`;
    const name = ROUTE_NAMES[part] || (i === parts.length - 1 ? part : '');
    if (name) {
      crumbs.push({ label: name, path: i < parts.length - 1 ? path : null });
    }
  });
  return crumbs;
};

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const menuRef = useRef(null);

  const breadcrumbs = getBreadcrumbs(location.pathname);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  return (
    <header className="px-4 lg:px-6 py-3 bg-white dark:bg-surface-800 border-b border-gray-200 dark:border-surface-700">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg bg-gray-100 dark:bg-surface-700 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors shrink-0"
            aria-label="Abrir menú"
          >
            <Menu size={18} className="text-gray-600 dark:text-surface-300" />
          </button>

          <nav className="hidden sm:flex items-center gap-1.5 text-sm min-w-0 overflow-hidden" aria-label="Breadcrumb">
            <Link to="/dashboard" className="text-gray-400 hover:text-primary-600 transition-colors shrink-0">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
              </svg>
            </Link>
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1.5 min-w-0">
                <ChevronRight size={14} className="text-gray-300 dark:text-surface-600 shrink-0" />
                {crumb.path ? (
                  <Link to={crumb.path} className="text-gray-500 dark:text-surface-400 hover:text-primary-600 transition-colors truncate">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-gray-900 dark:text-surface-100 font-medium truncate">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-lg bg-gray-100 dark:bg-surface-700 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors"
            aria-label={darkMode ? 'Modo claro' : 'Modo oscuro'}
          >
            {darkMode ? <Sun size={17} className="text-amber-500" /> : <Moon size={17} className="text-gray-500" />}
          </button>

          <NotificationBell />

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-3 pl-3 pr-2 py-1.5 border-l border-gray-200 dark:border-surface-600 hover:bg-gray-50 dark:hover:bg-surface-700 rounded-lg transition-colors"
              aria-label="Menú de usuario"
              aria-expanded={userMenuOpen}
            >
              <div className="hidden sm:block text-right">
                <p className="text-sm font-semibold text-gray-900 dark:text-surface-100 leading-tight">
                  {user?.Nombres} {user?.Apellido_paterno}
                </p>
                <p className="text-xs text-gray-500 dark:text-surface-400">{user?.Rol}</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-bold shadow-sm shadow-primary-900/20">
                {user?.Nombres?.charAt(0) || user?.username?.charAt(0)}
              </div>
            </button>

            <AnimatePresence>
              {userMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-surface-800 rounded-xl shadow-lg border border-gray-200 dark:border-surface-700 py-1.5 z-50"
                >
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-surface-700">
                    <p className="text-sm font-semibold text-gray-900 dark:text-surface-100">
                      {getGreeting()}, {user?.Nombres}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-surface-400 mt-0.5">{user?.correo || user?.username}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      to="/configuracion"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-surface-300 hover:bg-gray-50 dark:hover:bg-surface-700 transition-colors"
                    >
                      <Settings size={15} />
                      Configuración
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-colors"
                    >
                      <LogOut size={15} />
                      Cerrar Sesión
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
