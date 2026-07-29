import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, DollarSign, CreditCard, FileText, Settings,
  Shield, LogOut, X, Receipt, ArrowLeftRight, Calendar, BookOpen
} from 'lucide-react';

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/socios', label: 'Socios', icon: Users },
  { path: '/aportes', label: 'Aportes', icon: DollarSign },
  { path: '/prestamos', label: 'Préstamos', icon: CreditCard },
  { path: '/gastos', label: 'Gastos', icon: Receipt },
  { path: '/movimientos', label: 'Mov. Caja', icon: ArrowLeftRight },
  { path: '/reuniones', label: 'Reuniones', icon: Calendar },
  { path: '/actas', label: 'Actas', icon: BookOpen },
  { path: '/usuarios', label: 'Usuarios', icon: Shield },
  { path: '/reportes', label: 'Reportes', icon: FileText },
  { path: '/configuracion', label: 'Configuración', icon: Settings },
];

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside
        className={`
          fixed top-0 left-0 bottom-0 z-50 w-64
          glass-sidebar
          flex flex-col
          transform transition-transform duration-300 ease-out
          lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-sm shadow-primary-900/30">
                <div className="w-3.5 h-3.5 rounded-full bg-white/90" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white leading-tight">Fondos Rotatorios</h1>
                <p className="text-[10px] text-surface-400 font-medium uppercase tracking-wider">Sistema de Gestión</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
              aria-label="Cerrar menú"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          <div className="space-y-0.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.path === '/dashboard'
                ? (location.pathname === '/' || location.pathname === '/dashboard')
                : (location.pathname === item.path || location.pathname.startsWith(item.path + '/'));

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                    transition-all duration-150
                    ${isActive
                      ? 'bg-primary-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/10'
                    }
                  `}
                >
                  <Icon size={17} className={`shrink-0 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-9 h-9 rounded-lg bg-primary-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
              {user?.Nombres?.charAt(0) || user?.username?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user?.Nombres} {user?.Apellido_paterno}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user?.Rol}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-white/10 rounded-lg transition-all shrink-0"
              title="Cerrar Sesión"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
