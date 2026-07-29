import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, AlertTriangle, Clock, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import cuotasService from '../services/cuotasService';

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState({ vencidas: [], por_vencer: [], total: 0, total_vencidas: 0, total_por_vencer: 0 });
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  const loadNotifs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await cuotasService.getNotificaciones(7);
      setNotifs(data);
    } catch (e) {
      console.error('Notifications error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifs();
    const interval = setInterval(loadNotifs, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadNotifs]);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const formatCurrency = (v) => `S/ ${Number(v || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
  const formatDate = (d) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
  };

  const badgeCount = notifs.total;
  const hasUrgent = notifs.total_vencidas > 0;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg bg-gray-100 dark:bg-surface-700 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors"
        aria-label="Notificaciones"
        aria-expanded={open}
      >
        <Bell size={17} className={hasUrgent ? 'text-red-500' : 'text-gray-500 dark:text-surface-400'} />
        {badgeCount > 0 && (
          <span className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-bold text-white rounded-full px-1 ring-2 ring-white dark:ring-surface-800 ${hasUrgent ? 'bg-red-500' : 'bg-amber-500'}`}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-surface-800 rounded-xl shadow-xl border border-gray-200 dark:border-surface-700 z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-gray-100 dark:border-surface-700 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Notificaciones</h3>
              {badgeCount > 0 && (
                <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-full font-medium">
                  {badgeCount}
                </span>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {loading && notifs.total === 0 ? (
                <div className="px-4 py-8 text-center">
                  <div className="animate-pulse space-y-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-12 bg-gray-100 dark:bg-surface-700 rounded-lg" />
                    ))}
                  </div>
                </div>
              ) : badgeCount === 0 ? (
                <div className="px-4 py-8 text-center">
                  <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 inline-block mb-2">
                    <Clock size={18} className="text-emerald-500" />
                  </div>
                  <p className="text-sm font-medium text-gray-700 dark:text-surface-300">Todo al día</p>
                  <p className="text-xs text-gray-500 dark:text-surface-400 mt-0.5">No hay cuotas pendientes</p>
                </div>
              ) : (
                <>
                  {notifs.vencidas.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
                        <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 uppercase tracking-wide flex items-center gap-1.5">
                          <AlertTriangle size={12} />
                          Vencidas ({notifs.vencidas.length})
                        </p>
                      </div>
                      {notifs.vencidas.map(n => (
                        <Link
                          key={n.id}
                          to={`/prestamos`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-surface-700 transition-colors border-b border-gray-50 dark:border-surface-700/50"
                        >
                          <div className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/30 shrink-0">
                            <AlertTriangle size={13} className="text-red-600 dark:text-red-400" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-surface-100 truncate">{n.socio}</p>
                            <p className="text-[11px] text-red-600 dark:text-red-400">
                              Cuota #{n.cuota} — {n.dias_mora} día(s) de mora
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-semibold text-red-600 dark:text-red-400">{formatCurrency(n.monto)}</p>
                            <p className="text-[10px] text-gray-400 dark:text-surface-500">{formatDate(n.fecha_vencimiento)}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {notifs.por_vencer.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-amber-50 dark:bg-amber-900/10 border-b border-amber-100 dark:border-amber-900/20">
                        <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
                          <Clock size={12} />
                          Por vencer ({notifs.por_vencer.length})
                        </p>
                      </div>
                      {notifs.por_vencer.map(n => (
                        <Link
                          key={n.id}
                          to={`/prestamos`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-surface-700 transition-colors border-b border-gray-50 dark:border-surface-700/50"
                        >
                          <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 shrink-0">
                            <Clock size={13} className="text-amber-600 dark:text-amber-400" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-surface-100 truncate">{n.socio}</p>
                            <p className="text-[11px] text-amber-600 dark:text-amber-400">
                              Cuota #{n.cuota} — vence en {n.dias_restantes} día(s)
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(n.monto)}</p>
                            <p className="text-[10px] text-gray-400 dark:text-surface-500">{formatDate(n.fecha_vencimiento)}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {badgeCount > 0 && (
              <div className="px-4 py-2.5 border-t border-gray-100 dark:border-surface-700 bg-gray-50 dark:bg-surface-800/50">
                <Link
                  to="/prestamos"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline flex items-center justify-center gap-1"
                >
                  Ver todos los préstamos <ChevronRight size={12} />
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
