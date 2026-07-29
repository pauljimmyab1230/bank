import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, DollarSign, Filter, TrendingUp, FileText, FileSpreadsheet, Download, UserPlus, Users, UserX, Percent, Search, ChevronDown, Eye, EyeOff, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import aportesService from '../services/aportesService';
import reportesPdfService from '../services/reportesPdfService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const MESES = [
  { value: '01', label: 'Enero' }, { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' }, { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' }, { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' }, { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' }, { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' }
];

const currentYear = new Date().getFullYear();
const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - i);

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
    <td className="px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 bg-surface-200 rounded-full" />
        <div className="h-4 bg-surface-200 rounded w-32" />
      </div>
    </td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-24" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-24" /></td>
    <td className="px-4 py-3"><div className="h-8 bg-surface-200 rounded-xl w-20 mx-auto" /></td>
  </tr>
);

const AportesPage = () => {
  const [aportes, setAportes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filtroMes, setFiltroMes] = useState('');
  const [filtroAnio, setFiltroAnio] = useState('');
  const [filtroSocio, setFiltroSocio] = useState('');
  const [filtroSocioDebounced, setFiltroSocioDebounced] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, aporte: null, loading: false });
  const [expandedRow, setExpandedRow] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.Rol === 'ADMINISTRADOR';
  const toast = useAppToast();

  const filtroPeriodo = (filtroMes && filtroAnio) ? `${filtroAnio}-${filtroMes}` : '';

  useEffect(() => {
    const timer = setTimeout(() => setFiltroSocioDebounced(filtroSocio), 300);
    return () => clearTimeout(timer);
  }, [filtroSocio]);

  const loadAportes = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (filtroPeriodo) {
        params.periodo = filtroPeriodo;
      } else {
        if (filtroMes) params.mes = filtroMes;
        if (filtroAnio) params.anio = filtroAnio;
      }
      if (filtroSocioDebounced) params.search = filtroSocioDebounced;
      const data = await aportesService.getAll(params);
      setAportes(data.aportes);
      setPagination(data.pagination);
    } catch (error) {
      setAportes([]);
    } finally {
      setLoading(false);
    }
  }, [page, filtroPeriodo, filtroMes, filtroAnio, filtroSocioDebounced]);

  const loadStats = useCallback(async () => {
    try {
      const data = await aportesService.getEstadisticas(
        filtroPeriodo || null,
        !filtroPeriodo ? filtroMes || null : null,
        !filtroPeriodo ? filtroAnio || null : null
      );
      setStats(data);
    } catch (error) {}
  }, [filtroPeriodo, filtroMes, filtroAnio]);

  useEffect(() => { loadAportes(); }, [loadAportes]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleDelete = (id, nombre) => {
    if (!isAdmin) return;
    setConfirmDelete({ open: true, aporte: { id, nombre }, loading: false });
  };

  const confirmDeleteAporte = async () => {
    const { aporte } = confirmDelete;
    if (!aporte) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await aportesService.delete(aporte.id);
      toast.success(`Aporte de ${aporte.nombre} eliminado.`);
      setConfirmDelete({ open: false, aporte: null, loading: false });
      loadAportes();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar aporte');
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleDownloadComprobante = async (id) => {
    try {
      setDownloadingId(id);
      await reportesPdfService.downloadComprobanteAporte(id);
      toast.success('Comprobante descargado.');
    } catch (error) {
      toast.error('Error al descargar comprobante.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = { page: 1, limit: 9999 };
      if (filtroPeriodo) {
        params.periodo = filtroPeriodo;
      } else {
        if (filtroMes) params.mes = filtroMes;
        if (filtroAnio) params.anio = filtroAnio;
      }
      if (filtroSocioDebounced) params.search = filtroSocioDebounced;
      const data = await aportesService.getAll(params);
      const rows = data?.aportes || [];
      const exportData = rows.map((a, i) => ({
        '#': i + 1,
        Socio: `${a.socio_nombres || ''} ${a.socio_apellido_paterno || ''} ${a.socio_apellido_materno || ''}`.trim(),
        DNI: a.socio_dni || '',
        Periodo: formatPeriodo(a.periodo),
        Monto: Number(a.Monto || 0),
        Método: a.Metodo_pago || '',
        'Fecha Pago': a.Fecha_pago ? new Date(a.Fecha_pago).toLocaleDateString('es-PE') : '',
        Comprobante: a.Numero_comprobante || '',
        Observación: a.Observacion || '',
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      ws['!cols'] = [
        { wch: 5 }, { wch: 35 }, { wch: 10 }, { wch: 20 }, { wch: 12 },
        { wch: 15 }, { wch: 14 }, { wch: 15 }, { wch: 30 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Aportes');
      XLSX.writeFile(wb, `aportes_${filtroPeriodo || 'todos'}_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success('Excel exportado correctamente.');
    } catch (e) {
      toast.error('Error al exportar Excel.');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      await reportesPdfService.downloadAportesPorMes(filtroPeriodo || undefined);
      toast.success('PDF descargado correctamente.');
    } catch (e) {
      toast.error('Error al descargar PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const formatPeriodo = (periodo) => {
    if (!periodo) return '-';
    const [anio, mes] = periodo.split('-');
    const mesObj = MESES.find(m => m.value === mes);
    return mesObj ? `${mesObj.label} ${anio}` : periodo;
  };

  const isCurrentMonth = (periodo) => {
    if (!periodo) return false;
    const [anio, mes] = periodo.split('-');
    return anio === String(currentYear) && mes === currentMonth;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Aportes</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Registro de aportes de los socios</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExportExcel} className="btn-pill bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center gap-2">
            <FileSpreadsheet size={16} />Excel
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2 disabled:opacity-50"
          >
            <FileText size={16} />
            {downloadingPdf ? 'Generando...' : 'PDF'}
          </button>
          <Link to="/aportes/nuevo" className="btn-pill-primary flex items-center gap-2">
            <Plus size={20} />Registrar Aporte
          </Link>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Socios al día', value: stats.socios_con_aporte || 0, icon: Users, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 dark:bg-emerald-500/20' },
            { label: 'Socios pendientes', value: stats.socios_pendientes || 0, icon: UserX, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 dark:bg-amber-500/20' },
            { label: '% Cobro', value: `${stats.porcentaje_cobro || 0}%`, icon: Percent, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10 dark:bg-blue-500/20' },
            { label: 'Monto Total', value: `S/ ${Number(stats.monto_total || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`, icon: DollarSign, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-500/10 dark:bg-purple-500/20' },
          ].map((s) => (
            <div key={s.label} className="glass-card p-5">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${s.bg}`}><s.icon size={18} className={s.color} /></div>
                <div><p className="text-xs text-surface-500">{s.label}</p><p className={`text-xl font-bold ${s.color}`}>{s.value}</p></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2 items-center">
            <Filter size={18} className="text-surface-400" />
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={16} />
              <input
                type="text"
                placeholder="Buscar socio..."
                value={filtroSocio}
                onChange={(e) => { setFiltroSocio(e.target.value); setPage(1); }}
                className="input-pill w-full pl-9 text-sm"
              />
            </div>
            <select value={filtroMes} onChange={(e) => { setFiltroMes(e.target.value); setPage(1); }} className="select-soft w-full">
              <option value="">Mes</option>
              {MESES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
            <select value={filtroAnio} onChange={(e) => { setFiltroAnio(e.target.value); setPage(1); }} className="select-soft w-full">
              <option value="">Año</option>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            {(filtroMes || filtroAnio || filtroSocio) && (
              <button
                onClick={() => { setFiltroMes(''); setFiltroAnio(''); setFiltroSocio(''); setFiltroSocioDebounced(''); setPage(1); }}
                className="text-xs text-surface-500 hover:text-red-500 transition-colors whitespace-nowrap"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 uppercase">Socio</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 uppercase">Período</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 uppercase">Monto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 uppercase">Método</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 uppercase">Fecha Pago</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : aportes.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="p-4 rounded-full bg-surface-100 mb-4">
                        <DollarSign size={32} className="text-surface-400" />
                      </div>
                      <p className="text-surface-500 dark:text-surface-400 font-medium mb-1">No se encontraron aportes</p>
                      <p className="text-surface-400 dark:text-surface-500 text-sm mb-4">
                        {filtroPeriodo || filtroSocio
                          ? `No hay aportes para los filtros seleccionados`
                          : 'Comience registrando un nuevo aporte'}
                      </p>
                      {filtroPeriodo || filtroSocio ? (
                        <button
                          onClick={() => { setFiltroMes(''); setFiltroAnio(''); setFiltroSocio(''); setFiltroSocioDebounced(''); setPage(1); }}
                          className="btn-pill-secondary text-sm"
                        >
                          Ver todos los aportes
                        </button>
                      ) : (
                        <Link to="/aportes/nuevo" className="btn-pill-primary flex items-center gap-2 text-sm">
                          <Plus size={16} />Registrar Aporte
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                aportes.map((aporte) => {
                  const expanded = expandedRow === aporte.idAporte;
                  const highlight = isCurrentMonth(aporte.periodo);
                  return (
                    <AnimatePresence key={aporte.idAporte}>
                      <tr
                        className={`transition-colors ${highlight ? 'bg-primary-50/40 dark:bg-primary-900/10' : 'hover:bg-surface-50 dark:hover:bg-surface-700/30'}`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className={`h-9 w-9 rounded-full ${getAvatarColor(aporte.Socio_idSocio)} flex items-center justify-center flex-shrink-0`}>
                              <span className="text-white text-xs font-bold">{getInitials(aporte.socio_nombres, aporte.socio_apellido_paterno)}</span>
                            </div>
                            <div>
                              <span className="text-sm font-medium text-surface-800 dark:text-surface-200">
                                {aporte.socio_nombres} {aporte.socio_apellido_paterno}
                              </span>
                              {highlight && (
                                <span className="ml-2 text-[10px] font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 px-1.5 py-0.5 rounded-full">Este mes</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">{formatPeriodo(aporte.periodo)}</td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-semibold text-emerald-600">S/ {Number(aporte.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">{aporte.Metodo_pago}</td>
                        <td className="px-4 py-3 text-sm text-surface-500 dark:text-surface-400">
                          {aporte.Fecha_pago ? new Date(aporte.Fecha_pago).toLocaleDateString('es-PE') : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setExpandedRow(expanded ? null : aporte.idAporte)}
                              className="p-2 rounded-xl text-surface-400 hover:text-surface-600 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-600 transition-colors"
                              title={expanded ? 'Ocultar detalles' : 'Ver detalles'}
                            >
                              {expanded ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <div className="relative group">
                              <button
                                onClick={() => handleDownloadComprobante(aporte.idAporte)}
                                disabled={downloadingId === aporte.idAporte}
                                className="p-2 rounded-xl text-surface-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 disabled:opacity-50 transition-colors"
                                title="Descargar comprobante PDF"
                              >
                                {downloadingId === aporte.idAporte ? (
                                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent" />
                                ) : <FileText size={16} />}
                              </button>
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-surface-800 dark:bg-surface-700 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10">
                                Descargar comprobante PDF
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-surface-800" />
                              </div>
                            </div>
                            {isAdmin && (
                              <>
                                <Link
                                  to={`/aportes/${aporte.idAporte}/editar`}
                                  className="p-2 rounded-xl text-surface-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
                                  title="Editar"
                                >
                                  <Edit2 size={16} />
                                </Link>
                                <button
                                  onClick={() => handleDelete(aporte.idAporte, `${aporte.socio_nombres} ${aporte.socio_apellido_paterno}`)}
                                  className="p-2 rounded-xl text-surface-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                  title="Eliminar"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <motion.tr
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <td colSpan="6" className="px-4 py-3 bg-surface-50/80 dark:bg-surface-700/30 border-t border-surface-100/60 dark:border-surface-700/50">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm pl-12">
                              <div>
                                <span className="text-surface-500 dark:text-surface-400">DNI:</span>
                                <span className="ml-2 font-medium text-surface-700 dark:text-surface-300">{aporte.socio_dni || '-'}</span>
                              </div>
                              <div>
                                <span className="text-surface-500 dark:text-surface-400">Código:</span>
                                <span className="ml-2 font-medium text-surface-700 dark:text-surface-300">{aporte.socio_codigo || '-'}</span>
                              </div>
                              <div>
                                <span className="text-surface-500 dark:text-surface-400">Comprobante:</span>
                                <span className="ml-2 font-medium text-surface-700 dark:text-surface-300">{aporte.Numero_comprobante || 'Sin comprobante'}</span>
                              </div>
                              <div>
                                <span className="text-surface-500 dark:text-surface-400">Registrado por:</span>
                                <span className="ml-2 font-medium text-surface-700 dark:text-surface-300">{aporte.usuario_nombres} {aporte.usuario_apellido_paterno}</span>
                              </div>
                              {aporte.Observacion && (
                                <div className="md:col-span-4">
                                  <span className="text-surface-500 dark:text-surface-400">Observación:</span>
                                  <span className="ml-2 font-medium text-surface-700 dark:text-surface-300">{aporte.Observacion}</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      )}
                    </AnimatePresence>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="px-4 py-3 border-t border-surface-100/60 dark:border-surface-700/50 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Mostrando {((pagination.page - 1) * 10) + 1} a {Math.min(pagination.page * 10, pagination.total)} de {pagination.total}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-pill-secondary text-xs px-3 py-1.5 disabled:opacity-50">
                Anterior
              </button>
              {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <button key={pageNum} onClick={() => setPage(pageNum)} className={`text-xs px-3 py-1.5 rounded-2xl ${page === pageNum ? 'btn-pill-primary' : 'btn-pill-secondary'}`}>
                    {pageNum}
                  </button>
                );
              })}
              <button onClick={() => setPage(p => p + 1)} disabled={page === pagination.pages} className="btn-pill-secondary text-xs px-3 py-1.5 disabled:opacity-50">
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={confirmDelete.open}
        title="Eliminar aporte"
        message={`¿Está seguro de eliminar el aporte de ${confirmDelete.aporte?.nombre || ''}? Se creará un movimiento de reversión en caja. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        type="danger"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteAporte}
        onCancel={() => setConfirmDelete({ open: false, aporte: null, loading: false })}
      />
    </motion.div>
  );
};

export default AportesPage;
