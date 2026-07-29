import { useState, useEffect, useCallback, useRef, Fragment } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CreditCard, CheckCircle, XCircle, DollarSign, TrendingUp, AlertTriangle, Search, Filter, FileSpreadsheet, Download, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import prestamosService from '../services/prestamosService';
import reportesPdfService from '../services/reportesPdfService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const ESTADO_STYLES = {
  SOLICITADO: 'badge-warning',
  APROBADO: 'badge-info',
  DESEMBOLSADO: 'badge-success',
  CANCELADO: 'badge-neutral',
  MORA: 'badge-danger',
  RECHAZADO: 'badge-danger'
};

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500',
  'bg-rose-500', 'bg-cyan-500', 'bg-indigo-500', 'bg-pink-500',
];

const getInitials = (nombres, apellido) => {
  const n = (nombres || '').trim().charAt(0);
  const a = (apellido || '').trim().charAt(0);
  return (n + a).toUpperCase() || '?';
};

const getAvatarColor = (id) => AVATAR_COLORS[(id || 0) % AVATAR_COLORS.length];

const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td><div className="h-4 bg-surface-200 rounded w-24" /></td>
    <td>
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 bg-surface-200 rounded-full" />
        <div className="h-4 bg-surface-200 rounded w-32" />
      </div>
    </td>
    <td><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td><div className="h-4 bg-surface-200 rounded w-12" /></td>
    <td><div className="h-4 bg-surface-200 rounded w-8" /></td>
    <td><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td><div className="h-5 bg-surface-200 rounded-full w-16" /></td>
    <td><div className="h-8 bg-surface-200 rounded-xl w-8 mx-auto" /></td>
  </tr>
);

const PrestamosPage = () => {
  const [prestamos, setPrestamos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [confirmAction, setConfirmAction] = useState({ open: false, type: '', prestamo: null, loading: false });
  const debounceRef = useRef(null);
  const toast = useAppToast();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = user.Rol;

  const canAccion = userRole === 'ADMINISTRADOR' || userRole === 'PRESIDENTE';
  const canDesembolsar = userRole === 'ADMINISTRADOR' || userRole === 'TESORERO';
  const canEliminar = userRole === 'ADMINISTRADOR';

  const loadPrestamos = useCallback(async () => {
    try {
      setLoading(true);
      const data = await prestamosService.getAll({ page, limit: 10, estado: filtroEstado, search: busqueda });
      setPrestamos(data.prestamos);
      setPagination(data.pagination);
    } catch (error) {
      setPrestamos([]);
    } finally {
      setLoading(false);
    }
  }, [page, filtroEstado, busqueda]);

  const loadStats = useCallback(async () => {
    try {
      const data = await prestamosService.getEstadisticas();
      setStats(data);
    } catch (error) {}
  }, []);

  useEffect(() => { loadPrestamos(); }, [loadPrestamos]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setBusqueda(value); setPage(1); }, 300);
  };

  const handleAprobar = (id) => {
    if (!canAccion) return;
    setConfirmAction({ open: true, type: 'aprobar', prestamo: { id }, loading: false });
  };

  const handleDesembolsar = (id) => {
    if (!canDesembolsar) return;
    setConfirmAction({ open: true, type: 'desembolsar', prestamo: { id }, loading: false });
  };

  const handleRechazar = (id) => {
    if (!canAccion) return;
    setConfirmAction({ open: true, type: 'rechazar', prestamo: { id }, loading: false });
  };

  const handleCancelar = (id) => {
    if (!canDesembolsar) return;
    setConfirmAction({ open: true, type: 'cancelar', prestamo: { id }, loading: false });
  };

  const handleEliminar = (id) => {
    if (!canEliminar) return;
    setConfirmAction({ open: true, type: 'eliminar', prestamo: { id }, loading: false });
  };

  const confirmActionExec = async () => {
    const { type, prestamo } = confirmAction;
    if (!prestamo) return;
    setConfirmAction((prev) => ({ ...prev, loading: true }));
    try {
      if (type === 'aprobar') {
        await prestamosService.aprobar(prestamo.id);
        toast.success('Préstamo aprobado exitosamente.');
      } else if (type === 'desembolsar') {
        await prestamosService.desembolsar(prestamo.id);
        toast.success('Préstamo desembolsado exitosamente.');
      } else if (type === 'rechazar') {
        await prestamosService.rechazar(prestamo.id);
        toast.success('Préstamo rechazado.');
      } else if (type === 'cancelar') {
        await prestamosService.cancelar(prestamo.id);
        toast.success('Préstamo cancelado exitosamente.');
      } else if (type === 'eliminar') {
        await prestamosService.delete(prestamo.id);
        toast.success('Préstamo eliminado.');
      }
      setConfirmAction({ open: false, type: '', prestamo: null, loading: false });
      loadPrestamos();
      loadStats();
    } catch (err) {
      const msg = err.response?.data?.error || `Error al ${type} préstamo`;
      toast.error(msg);
      setConfirmAction((prev) => ({ ...prev, loading: false }));
    }
  };

  const confirmMessages = {
    aprobar: { title: 'Aprobar Préstamo', message: '¿Estás seguro de aprobar este préstamo?' },
    desembolsar: { title: 'Desembolsar Préstamo', message: '¿Confirmar desembolso del préstamo? Se registrará un egreso en caja.' },
    rechazar: { title: 'Rechazar Préstamo', message: '¿Estás seguro de rechazar este préstamo?' },
    cancelar: { title: 'Cancelar Préstamo', message: '¿Estás seguro de cancelar este préstamo desembolsado? Se reversará el desembolso en caja.' },
    eliminar: { title: 'Eliminar Préstamo', message: '¿Estás seguro de eliminar este préstamo? Esta acción no se puede deshacer.' },
  };

  const exportExcel = () => {
    if (prestamos.length === 0) return toast.info('No hay datos para exportar.');
    const rows = prestamos.map(p => ({
      'N° Préstamo': p.Numero,
      'Socio': `${p.socio_nombres || ''} ${p.socio_apellido_paterno || ''} ${p.socio_apellido_materno || ''}`.trim(),
      'DNI': p.socio_dni || '',
      'Monto': Number(p.Monto),
      'Tasa (%)': p.tasa_interes,
      'Cuotas': p.numero_cuotas,
      'Saldo Pendiente': Number(p.saldo_pendiente || 0),
      'Estado': p.Estado,
      'Fecha Solicitud': p.fecha_solicitud ? new Date(p.fecha_solicitud).toLocaleDateString('es-PE') : '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Préstamos');
    XLSX.writeFile(wb, `prestamos_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Excel exportado.');
  };

  const exportPdf = async () => {
    if (prestamos.length === 0) return toast.info('No hay datos para exportar.');
    try {
      const headers = ['N° Préstamo', 'Socio', 'DNI', 'Monto', 'Tasa', 'Cuotas', 'Saldo Pendiente', 'Estado'];
      const rows = prestamos.map(p => [
        p.Numero,
        `${p.socio_nombres || ''} ${p.socio_apellido_paterno || ''} ${p.socio_apellido_materno || ''}`.trim(),
        p.socio_dni || '',
        `S/ ${Number(p.Monto).toFixed(2)}`,
        `${p.tasa_interes}%`,
        p.numero_cuotas,
        `S/ ${Number(p.saldo_pendiente || 0).toFixed(2)}`,
        p.Estado,
      ]);
      await reportesPdfService.downloadPdf('Listado de Préstamos', headers, rows, `prestamos_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('PDF exportado.');
    } catch {
      toast.error('Error al exportar PDF.');
    }
  };

  const getEstadoBadge = (estado) => (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${ESTADO_STYLES[estado] || 'badge-neutral'}`}>
      {estado}
    </span>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-100">Préstamos</h1>
        <div className="flex items-center gap-3">
          <button onClick={exportExcel} className="btn-pill bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center gap-2">
            <FileSpreadsheet size={18} /> Excel
          </button>
          <button onClick={exportPdf} className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2">
            <Download size={18} /> PDF
          </button>
          <Link to="/prestamos/nuevo" className="btn-pill-primary flex items-center gap-2">
            <Plus size={20} /> Nuevo Préstamo
          </Link>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="glass-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 dark:bg-blue-900/30 p-2">
                <CreditCard size={20} className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">Total Préstamos</p>
                <p className="text-xl font-bold text-surface-800 dark:text-surface-100">{stats.total_prestamos || 0}</p>
              </div>
            </div>
          </div>
          <div className="glass-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-green-100 dark:bg-green-900/30 p-2">
                <TrendingUp size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">Activos / Desembolsados</p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400">{stats.prestamos_activos || 0}</p>
              </div>
            </div>
          </div>
          <div className="glass-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary-100 dark:bg-primary-900/30 p-2">
                <DollarSign size={20} className="text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">Saldo Pendiente</p>
                <p className="text-xl font-bold text-primary-600 dark:text-primary-400">S/ {Number(stats.saldo_pendiente || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
              </div>
            </div>
          </div>
          <div className="glass-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-red-100 dark:bg-red-900/30 p-2">
                <AlertTriangle size={20} className="text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">En Mora</p>
                <p className="text-xl font-bold text-red-600 dark:text-red-400">{stats.prestamos_mora || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="glass-card mb-6">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar por socio, DNI o N° préstamo..."
                value={searchInput}
                onChange={handleSearchChange}
                className="input-pill w-full pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={18} className="text-surface-400" />
              <select
                value={filtroEstado}
                onChange={(e) => { setFiltroEstado(e.target.value); setPage(1); }}
                className="select-soft"
              >
                <option value="">Todos los estados</option>
                <option value="SOLICITADO">Solicitados</option>
                <option value="APROBADO">Aprobados</option>
                <option value="DESEMBOLSADO">Desembolsados</option>
                <option value="CANCELADO">Cancelados</option>
                <option value="RECHAZADO">Rechazados</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">N° Préstamo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Socio</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Monto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Tasa</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Cuotas</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Saldo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-surface-700/50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : prestamos.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center text-surface-400">
                    <CreditCard size={40} className="mx-auto mb-3 text-surface-300" />
                    <p className="font-medium text-surface-500 dark:text-surface-400">No se encontraron préstamos</p>
                    <p className="text-sm mt-1">
                      {busqueda || filtroEstado
                        ? 'Intenta ajustar los filtros de búsqueda'
                        : 'Comienza creando un nuevo préstamo'}
                    </p>
                    {!busqueda && !filtroEstado && (
                      <Link to="/prestamos/nuevo" className="btn-pill-primary mt-4 inline-flex items-center gap-2">
                        <Plus size={16} /> Nuevo Préstamo
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                prestamos.map((prestamo) => (
                  <Fragment key={prestamo.idPrestamo}>
                    <tr className="hover:bg-surface-50/60 dark:hover:bg-surface-700/30 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-surface-800 dark:text-surface-200">{prestamo.Numero}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`h-9 w-9 rounded-full flex items-center justify-center text-white text-sm font-bold ${getAvatarColor(prestamo.Socio_idSocio)}`}>
                            {getInitials(prestamo.socio_nombres, prestamo.socio_apellido_paterno)}
                          </div>
                            <div>
                            <div className="text-sm font-medium text-surface-800 dark:text-surface-200">
                              {prestamo.socio_nombres} {prestamo.socio_apellido_paterno} {prestamo.socio_apellido_materno}
                            </div>
                            <div className="text-xs text-surface-400 dark:text-surface-500">{prestamo.socio_dni || ''}</div>
                          </div>
                          <button
                            onClick={() => setExpandedRow(expandedRow === prestamo.idPrestamo ? null : prestamo.idPrestamo)}
                            className="ml-1 p-1 rounded text-surface-400 hover:text-surface-600 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-600 transition-colors"
                          >
                            {expandedRow === prestamo.idPrestamo ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-semibold">S/ {Number(prestamo.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">{prestamo.tasa_interes}%</td>
                      <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">{prestamo.numero_cuotas}</td>
                      <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">S/ {Number(prestamo.saldo_pendiente || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3">{getEstadoBadge(prestamo.Estado)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            to={`/prestamos/${prestamo.idPrestamo}`}
                            className="p-2 rounded-xl text-surface-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                            title="Ver detalle"
                          >
                            <CreditCard size={18} />
                          </Link>
                          {prestamo.Estado === 'SOLICITADO' && canAccion && (
                            <>
                              <button
                                onClick={() => handleAprobar(prestamo.idPrestamo)}
                                className="p-2 rounded-xl text-surface-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                                title="Aprobar"
                              >
                                <CheckCircle size={18} />
                              </button>
                              <button
                                onClick={() => handleRechazar(prestamo.idPrestamo)}
                                className="p-2 rounded-xl text-surface-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                title="Rechazar"
                              >
                                <XCircle size={18} />
                              </button>
                            </>
                          )}
                          {prestamo.Estado === 'APROBADO' && canDesembolsar && (
                            <button
                              onClick={() => handleDesembolsar(prestamo.idPrestamo)}
                              className="btn-pill-primary text-xs px-3 py-1"
                              title="Desembolsar"
                            >
                              Desembolsar
                            </button>
                          )}
                          {prestamo.Estado === 'DESEMBOLSADO' && canDesembolsar && (
                            <button
                              onClick={() => handleCancelar(prestamo.idPrestamo)}
                              className="p-2 rounded-xl text-surface-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
                              title="Cancelar préstamo"
                            >
                              <XCircle size={18} />
                            </button>
                          )}
                          {['SOLICITADO', 'RECHAZADO'].includes(prestamo.Estado) && canEliminar && (
                            <button
                              onClick={() => handleEliminar(prestamo.idPrestamo)}
                              className="p-2 rounded-xl text-surface-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    <AnimatePresence>
                      {expandedRow === prestamo.idPrestamo && (
                        <tr>
                          <td colSpan="8" className="p-0">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="px-6 py-3 bg-surface-50/40 dark:bg-surface-700/30 border-b border-surface-100/60 dark:border-surface-700/50 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                                <div>
                                  <span className="text-surface-400">Código: </span>
                                  <span className="font-medium text-surface-700 dark:text-surface-300">{prestamo.socio_codigo || '-'}</span>
                                </div>
                                <div>
                                  <span className="text-surface-400">DNI: </span>
                                  <span className="font-medium text-surface-700 dark:text-surface-300">{prestamo.socio_dni || '-'}</span>
                                </div>
                                <div>
                                  <span className="text-surface-400">Fecha solicitud: </span>
                                  <span className="font-medium text-surface-700 dark:text-surface-300">
                                    {prestamo.fecha_solicitud ? new Date(prestamo.fecha_solicitud).toLocaleDateString('es-PE') : '-'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-surface-400">Motivo: </span>
                                  <span className="font-medium text-surface-700 dark:text-surface-300">{prestamo.motivo || '-'}</span>
                                </div>
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="px-4 py-3 border-t border-surface-100/60 dark:border-surface-700/50 flex items-center justify-between">
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Mostrando {((pagination.page - 1) * 10) + 1} a {Math.min(pagination.page * 10, pagination.total)} de {pagination.total}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-pill-secondary text-xs disabled:opacity-50"
              >
                Anterior
              </button>
              {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`text-xs ${page === pageNum ? 'btn-pill-primary' : 'btn-pill-secondary'}`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page === pagination.pages}
                className="btn-pill-secondary text-xs disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={confirmAction.open}
        onClose={() => setConfirmAction({ open: false, type: '', prestamo: null, loading: false })}
        onConfirm={confirmActionExec}
        title={confirmMessages[confirmAction.type]?.title || ''}
        message={confirmMessages[confirmAction.type]?.message || ''}
        confirmText={confirmAction.type === 'eliminar' ? 'Eliminar' : confirmAction.type === 'rechazar' ? 'Rechazar' : 'Confirmar'}
        type={confirmAction.type === 'eliminar' || confirmAction.type === 'rechazar' ? 'danger' : 'primary'}
        loading={confirmAction.loading}
      />
    </motion.div>
  );
};

export default PrestamosPage;
