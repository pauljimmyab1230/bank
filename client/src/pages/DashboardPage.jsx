import { useState, useEffect, useCallback } from 'react';
import { Users, DollarSign, CreditCard, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight, RefreshCw, ExternalLink, Calendar, Clock, TrendingDown, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import sociosService from '../services/sociosService';
import aportesService from '../services/aportesService';
import prestamosService from '../services/prestamosService';
import movimientosService from '../services/movimientosService';
import cuotasService from '../services/cuotasService';
import reunionesService from '../services/reunionesService';
import DashboardCharts from '../components/DashboardCharts';
import { useAuth } from '../context/AuthContext';

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.3 } }),
};

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    socios: { total: 0, activos: 0 },
    aportes: { total_aportes: 0, monto_total: 0 },
    prestamos: { total_prestamos: 0, prestamos_activos: 0, saldo_pendiente: 0, prestamos_mora: 0 }
  });
  const [saldoCaja, setSaldoCaja] = useState(0);
  const [movimientos, setMovimientos] = useState([]);
  const [resumenMes, setResumenMes] = useState({ total_ingresos: 0, total_egresos: 0, balance: 0 });
  const [cuotasPorVencer, setCuotasPorVencer] = useState({ cantidad: 0, monto_total: 0 });
  const [proximaReunion, setProximaReunion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const now = new Date();
      const primerDia = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const ultimoDia = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

      const [sociosStats, aportesStats, prestamosStats, saldoData, movimientosData, resumenData, cuotasData, reunionData] = await Promise.allSettled([
        sociosService.getEstadisticas(),
        aportesService.getEstadisticas(),
        prestamosService.getEstadisticas(),
        movimientosService.getSaldoActual(),
        movimientosService.getAll({ limit: 8 }),
        movimientosService.getResumen({ fecha_desde: primerDia, fecha_hasta: ultimoDia }),
        cuotasService.getPorVencer(7),
        reunionesService.getProxima()
      ]);

      const failed = [sociosStats, aportesStats, prestamosStats, saldoData, movimientosData, resumenData, cuotasData, reunionData]
        .filter(r => r.status === 'rejected');
      if (failed.length > 0) {
        setError('Algunos datos no pudieron cargarse. Intente actualizar.');
      }

      setStats({
        socios: sociosStats.status === 'fulfilled' ? sociosStats.value : { total: 0, activos: 0 },
        aportes: aportesStats.status === 'fulfilled' ? aportesStats.value : { total_aportes: 0, monto_total: 0 },
        prestamos: prestamosStats.status === 'fulfilled' ? prestamosStats.value : { total_prestamos: 0, prestamos_activos: 0, saldo_pendiente: 0, prestamos_mora: 0 }
      });
      if (saldoData.status === 'fulfilled') setSaldoCaja(Number(saldoData.value.saldo || saldoData.value.monto || 0));
      if (movimientosData.status === 'fulfilled') {
        const movs = movimientosData.value;
        setMovimientos(Array.isArray(movs) ? movs : movs.movimientos || []);
      }
      if (resumenData.status === 'fulfilled') {
        setResumenMes({
          total_ingresos: Number(resumenData.value.total_ingresos || 0),
          total_egresos: Number(resumenData.value.total_egresos || 0),
          balance: Number(resumenData.value.balance || 0)
        });
      }
      if (cuotasData.status === 'fulfilled') {
        setCuotasPorVencer({
          cantidad: cuotasData.value.cantidad || 0,
          monto_total: Number(cuotasData.value.monto_total || 0)
        });
      }
      if (reunionData.status === 'fulfilled') {
        setProximaReunion(reunionData.value);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setError('Error al cargar el dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const formatCurrency = (amount) => `S/ ${Number(amount || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDate = (date) => { if (!date) return '-'; try { return new Date(date).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }); } catch { return '-'; } };
  const formatTime = (datetime) => { if (!datetime) return '-'; try { return new Date(datetime).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }); } catch { return '-'; } };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const getMovimientoIcon = (tipo) => {
    if (tipo === 'INGRESO') return <ArrowUpRight size={14} className="text-emerald-500" />;
    return <ArrowDownRight size={14} className="text-red-500" />;
  };

  const kpiCards = [
    { label: 'Total Socios', value: stats.socios.total, sub: `${stats.socios.activos} activos`, icon: Users, iconBg: 'bg-blue-50 dark:bg-blue-900/30', iconColor: 'text-blue-600 dark:text-blue-400', link: '/socios' },
    { label: 'Total Aportes', value: formatCurrency(stats.aportes.monto_total), sub: `${stats.aportes.total_aportes} registros`, icon: DollarSign, iconBg: 'bg-emerald-50 dark:bg-emerald-900/30', iconColor: 'text-emerald-600 dark:text-emerald-400', link: '/aportes' },
    { label: 'Saldo Pendiente', value: formatCurrency(stats.prestamos.saldo_pendiente), sub: `${stats.prestamos.prestamos_activos} activos`, icon: CreditCard, iconBg: 'bg-amber-50 dark:bg-amber-900/30', iconColor: 'text-amber-600 dark:text-amber-400', link: '/prestamos' },
    { label: 'Saldo Caja', value: formatCurrency(saldoCaja), sub: null, icon: Wallet, iconBg: 'bg-violet-50 dark:bg-violet-900/30', iconColor: 'text-violet-600 dark:text-violet-400', link: '/movimientos' },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse h-24 rounded-xl bg-gray-200 dark:bg-surface-700" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="animate-pulse glass-card p-5">
              <div className="h-10 w-10 bg-gray-200 dark:bg-surface-600 rounded-lg mb-3" />
              <div className="h-3 bg-gray-200 dark:bg-surface-600 rounded w-20 mb-2" />
              <div className="h-6 bg-gray-200 dark:bg-surface-600 rounded w-28" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="animate-pulse glass-card p-5 h-44">
              <div className="h-3 bg-gray-200 dark:bg-surface-600 rounded w-28 mb-4" />
              <div className="space-y-3">
                <div className="h-2.5 bg-gray-200 dark:bg-surface-600 rounded w-full" />
                <div className="h-2.5 bg-gray-200 dark:bg-surface-600 rounded w-3/4" />
                <div className="h-2.5 bg-gray-200 dark:bg-surface-600 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const maxMes = Math.max(resumenMes.total_ingresos, resumenMes.total_egresos, 1);
  const ingresosWidth = (resumenMes.total_ingresos / maxMes) * 100;
  const egresosWidth = (resumenMes.total_egresos / maxMes) * 100;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-gradient-to-r from-primary-700 via-primary-600 to-primary-500 p-5 lg:p-6 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md shadow-primary-900/20"
      >
        <div>
          <h1 className="text-xl lg:text-2xl font-bold mb-0.5">
            {getGreeting()}, {user?.Nombres}
          </h1>
          <p className="text-primary-100 text-sm">
            Aquí está el resumen de tu sistema de fondos rotatorios
          </p>
        </div>
        <button
          onClick={loadDashboard}
          className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors text-sm font-medium shrink-0"
        >
          <RefreshCw size={15} />
          Actualizar
        </button>
      </motion.div>

      {error && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 text-amber-700 dark:text-amber-400 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <motion.div key={kpi.label} custom={i} initial="hidden" animate="visible" variants={fadeUp}>
              <Link to={kpi.link} className="block glass-card p-5 hover:shadow-md transition-all group">
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2.5 rounded-lg ${kpi.iconBg}`}>
                    <Icon size={20} className={kpi.iconColor} />
                  </div>
                  <ExternalLink size={13} className="text-gray-300 dark:text-surface-600 group-hover:text-primary-500 transition-colors" />
                </div>
                <p className="text-xs text-gray-500 dark:text-surface-400 mb-0.5">{kpi.label}</p>
                <p className="text-xl font-bold text-gray-900 dark:text-surface-100">{kpi.value}</p>
                {kpi.sub && <p className="text-xs text-gray-500 dark:text-surface-400 mt-1">{kpi.sub}</p>}
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Section */}
      <DashboardCharts />

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Ingresos vs Egresos */}
        <motion.div custom={4} initial="hidden" animate="visible" variants={fadeUp}>
          <div className="glass-card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Ingresos vs Egresos</h3>
              <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-md font-medium">Este mes</span>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-gray-500 dark:text-surface-400 flex items-center gap-1.5">
                    <TrendingUp size={13} className="text-emerald-500" /> Ingresos
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(resumenMes.total_ingresos)}</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-surface-700 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${ingresosWidth}%` }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    className="bg-emerald-500 h-2 rounded-full"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-gray-500 dark:text-surface-400 flex items-center gap-1.5">
                    <TrendingDown size={13} className="text-red-500" /> Egresos
                  </span>
                  <span className="font-semibold text-red-500 dark:text-red-400">{formatCurrency(resumenMes.total_egresos)}</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-surface-700 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(egresosWidth, 100)}%` }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                    className="bg-red-500 h-2 rounded-full"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-gray-100 dark:border-surface-700 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-surface-400">Balance</span>
                <span className={`text-sm font-bold ${resumenMes.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                  {resumenMes.balance >= 0 ? '+' : ''}{formatCurrency(resumenMes.balance)}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Cuotas por vencer */}
        <motion.div custom={5} initial="hidden" animate="visible" variants={fadeUp}>
          <div className="glass-card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Cuotas por Vencer</h3>
              <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-md font-medium">7 días</span>
            </div>
            {cuotasPorVencer.cantidad > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-800/30">
                  <div className="p-2 rounded-lg bg-amber-500">
                    <Clock size={18} className="text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">{cuotasPorVencer.cantidad}</p>
                    <p className="text-[11px] text-amber-600 dark:text-amber-500 font-medium">cuota(s) por vencer</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-surface-400">Monto a cobrar:</span>
                  <span className="font-bold text-amber-700 dark:text-amber-400">{formatCurrency(cuotasPorVencer.monto_total)}</span>
                </div>
                <Link to="/prestamos" className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">
                  Ver préstamos <ExternalLink size={11} />
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 mb-3">
                  <Clock size={20} className="text-emerald-500" />
                </div>
                <p className="text-sm font-medium text-gray-700 dark:text-surface-300">Todo al día</p>
                <p className="text-xs text-gray-500 dark:text-surface-400 mt-0.5">No hay cuotas por vencer</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Próxima reunión */}
        <motion.div custom={6} initial="hidden" animate="visible" variants={fadeUp}>
          <div className="glass-card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Próxima Reunión</h3>
              <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-md font-medium">Programada</span>
            </div>
            {proximaReunion ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200/60 dark:border-blue-800/30">
                  <div className="p-2 rounded-lg bg-blue-500">
                    <Calendar size={18} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-400 truncate">{proximaReunion.titulo || proximaReunion.Tipo}</p>
                    <p className="text-[11px] text-blue-500 dark:text-blue-500">{proximaReunion.Numero}</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar size={13} className="text-gray-400 dark:text-surface-500" />
                    <span className="text-gray-600 dark:text-surface-400">{formatDate(proximaReunion.Fecha)}</span>
                  </div>
                  {proximaReunion.hora_inicio && (
                    <div className="flex items-center gap-2">
                      <Clock size={13} className="text-gray-400 dark:text-surface-500" />
                      <span className="text-gray-600 dark:text-surface-400">{formatTime(proximaReunion.hora_inicio)}</span>
                    </div>
                  )}
                  {proximaReunion.Lugar && (
                    <div className="flex items-center gap-2">
                      <svg className="w-3.5 h-3.5 text-gray-400 dark:text-surface-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-gray-600 dark:text-surface-400 truncate">{proximaReunion.Lugar}</span>
                    </div>
                  )}
                </div>
                <Link to={`/reuniones/${proximaReunion.idReunion}`} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">
                  Ver detalle <ExternalLink size={11} />
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="p-3 rounded-lg bg-gray-100 dark:bg-surface-700 mb-3">
                  <Calendar size={20} className="text-gray-400 dark:text-surface-500" />
                </div>
                <p className="text-sm font-medium text-gray-700 dark:text-surface-300">Sin reuniones</p>
                <Link to="/reuniones/nueva" className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium mt-1">
                  Programar reunión
                </Link>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Movements table */}
        <motion.div custom={7} initial="hidden" animate="visible" variants={fadeUp} className="lg:col-span-2">
          <div className="glass-card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-surface-700 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-surface-100">Últimos Movimientos</h3>
              <Link to="/movimientos" className="text-sm text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">
                Ver todos <ExternalLink size={13} />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="table-soft">
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Descripción</th>
                    <th>Monto</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center">
                          <div className="p-3 rounded-lg bg-gray-100 dark:bg-surface-700 mb-3">
                            <TrendingUp size={20} className="text-gray-400 dark:text-surface-500" />
                          </div>
                          <p className="text-sm font-medium text-gray-600 dark:text-surface-400">No hay movimientos</p>
                          <p className="text-xs text-gray-400 dark:text-surface-500 mt-0.5">Los movimientos aparecerán aquí</p>
                        </div>
                      </td>
                    </tr>
                  ) : movimientos.map((mov, idx) => (
                    <tr key={mov.idMovimientoCaja || idx}>
                      <td>
                        <div className="flex items-center gap-2">
                          {getMovimientoIcon(mov.tipo)}
                          <span className="text-sm font-medium text-gray-700 dark:text-surface-300">{mov.tipo}</span>
                        </div>
                      </td>
                      <td className="text-sm text-gray-600 dark:text-surface-400 max-w-[200px] truncate">{mov.concepto || '-'}</td>
                      <td className={`text-sm font-semibold ${mov.tipo === 'INGRESO' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                        {mov.tipo === 'INGRESO' ? '+' : '-'}{formatCurrency(mov.monto)}
                      </td>
                      <td className="text-sm text-gray-500 dark:text-surface-400">{new Date(mov.fecha_movimiento).toLocaleDateString('es-PE')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Quick actions */}
          <motion.div custom={8} initial="hidden" animate="visible" variants={fadeUp}>
            <div className="glass-card p-5">
              <h3 className="text-base font-semibold text-gray-900 dark:text-surface-100 mb-3">Acciones Rápidas</h3>
              <div className="space-y-1.5">
                {[
                  { to: '/socios/nuevo', label: 'Nuevo Socio', icon: Users, iconBg: 'bg-blue-50 dark:bg-blue-900/30', iconColor: 'text-blue-600 dark:text-blue-400' },
                  { to: '/aportes/nuevo', label: 'Registrar Aporte', icon: DollarSign, iconBg: 'bg-emerald-50 dark:bg-emerald-900/30', iconColor: 'text-emerald-600 dark:text-emerald-400' },
                  { to: '/prestamos/nuevo', label: 'Nuevo Préstamo', icon: CreditCard, iconBg: 'bg-amber-50 dark:bg-amber-900/30', iconColor: 'text-amber-600 dark:text-amber-400' },
                  { to: '/prestamos?estado=MORA', label: 'Ver Morosos', icon: AlertTriangle, iconBg: 'bg-red-50 dark:bg-red-900/30', iconColor: 'text-red-600 dark:text-red-400' },
                ].map((action) => (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="flex items-center gap-3 p-2.5 rounded-lg border border-gray-100 dark:border-surface-700 hover:border-primary-300 dark:hover:border-primary-700 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all group"
                  >
                    <div className={`p-1.5 rounded-md ${action.iconBg}`}>
                      <action.icon size={15} className={action.iconColor} />
                    </div>
                    <span className="font-medium text-sm text-gray-700 dark:text-surface-300 group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors">{action.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Alert card */}
          {stats.prestamos.prestamos_mora > 0 && (
            <motion.div custom={9} initial="hidden" animate="visible" variants={fadeUp}>
              <div className="rounded-xl p-5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="p-1.5 rounded-lg bg-red-500">
                    <AlertTriangle className="text-white" size={15} />
                  </div>
                  <h3 className="font-semibold text-red-700 dark:text-red-400 text-sm">Alerta de Mora</h3>
                </div>
                <p className="text-sm text-red-600 dark:text-red-400 mb-2">
                  Tiene <strong>{stats.prestamos.prestamos_mora}</strong> préstamo(s) en mora.
                </p>
                <Link to="/prestamos?estado=MORA" className="text-sm font-medium text-red-700 dark:text-red-400 underline hover:no-underline">
                  Ver detalles
                </Link>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
