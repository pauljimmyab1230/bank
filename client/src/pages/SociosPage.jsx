import { useState, useEffect, useCallback, useRef, Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Edit2, Trash2, Eye, Users, Download, ChevronDown, ChevronUp, ArrowUpDown, ArrowUp, ArrowDown, FileSpreadsheet, Phone, MapPin, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import sociosService from '../services/sociosService';
import reportesPdfService from '../services/reportesPdfService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const ESTADO_MAP = { A: 'ACTIVO', I: 'INACTIVO', R: 'RETIRADO', S: 'SUSPENDIDO' };
const ESTADO_BADGE = { A: 'badge-success', I: 'badge-neutral', R: 'badge-danger', S: 'badge-warning' };
const GENDERO_MAP = { M: 'Masculino', F: 'Femenino' };
const ESTADO_CIVIL_MAP = { S: 'Soltero/a', C: 'Casado/a', D: 'Divorciado/a', V: 'Viudo/a', U: 'Unión Libre' };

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

const HighlightText = ({ text, search }) => {
  if (!search || !text) return <>{text}</>;
  const parts = text.split(new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return <>{parts.map((part, i) =>
    part.toLowerCase() === search.toLowerCase()
      ? <mark key={i} className="bg-amber-200/70 text-surface-900 rounded px-0.5">{part}</mark>
      : part
  )}</>;
};

const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td>
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 bg-surface-200 rounded-full" />
        <div className="h-4 bg-surface-200 rounded w-28" />
      </div>
    </td>
    <td className="hidden md:table-cell"><div className="h-4 bg-surface-200 rounded w-24" /></td>
    <td className="hidden lg:table-cell"><div className="h-4 bg-surface-200 rounded w-24" /></td>
    <td className="hidden lg:table-cell"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td><div className="h-5 bg-surface-200 rounded-full w-16" /></td>
    <td><div className="h-8 bg-surface-200 rounded-xl w-20 mx-auto" /></td>
  </tr>
);

const SortIcon = ({ column, sortConfig }) => {
  if (sortConfig.column !== column) return <ArrowUpDown size={14} className="text-surface-300" />;
  return sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-primary-500" /> : <ArrowDown size={14} className="text-primary-500" />;
};

const SociosPage = () => {
  const [socios, setSocios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [expandedRow, setExpandedRow] = useState(null);
  const [sortConfig, setSortConfig] = useState({ column: null, direction: 'asc' });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, socio: null, loading: false });
  const debounceRef = useRef(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.Rol === 'ADMINISTRADOR';
  const toast = useAppToast();

  const loadSocios = useCallback(async () => {
    try {
      setLoading(true);
      const data = await sociosService.getAll({ page, limit: 10, search, estado: filtroEstado });
      if (data && data.socios) { setSocios(data.socios); setPagination(data.pagination); }
      else if (Array.isArray(data)) { setSocios(data); setPagination({ page: 1, pages: 1, total: data.length }); }
    } catch (error) { setSocios([]); } finally { setLoading(false); }
  }, [page, search, filtroEstado]);

  const loadStats = useCallback(async () => { try { const d = await sociosService.getEstadisticas(); if (d) setStats(d); } catch {} }, []);
  useEffect(() => { loadSocios(); }, [loadSocios]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setSearch(value); setPage(1); }, 300);
  };

  const handleDelete = (id, nombre) => {
    if (!isAdmin) return;
    setConfirmDelete({ open: true, socio: { id, nombre }, loading: false });
  };

  const confirmDeleteSocio = async () => {
    const { socio } = confirmDelete;
    if (!socio) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await sociosService.delete(socio.id);
      toast.success(`Socio ${socio.nombre} eliminado.`);
      setConfirmDelete({ open: false, socio: null, loading: false });
      loadSocios();
      loadStats();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al eliminar socio';
      toast.error(msg);
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleDownloadLista = async () => {
    try { setDownloadingPdf(true); await reportesPdfService.downloadListaSocios({ search, estado: filtroEstado }); toast.success('PDF descargado.'); } catch (e) { toast.error('Error al descargar PDF.'); } finally { setDownloadingPdf(false); }
  };

  const handleExportExcel = async () => {
    try {
      const data = await sociosService.getAll({ page: 1, limit: 9999, search, estado: filtroEstado });
      const rows = data?.socios || (Array.isArray(data) ? data : []);
      const exportData = rows.map((s, i) => ({
        '#': i + 1,
        Código: s.Codigo,
        DNI: s.Dni,
        Nombres: s.Nombres,
        'Apellido Paterno': s.Apellido_paterno,
        'Apellido Materno': s.Apellido_materno || '',
        Género: GENDERO_MAP[s.Genero] || s.Genero || '',
        'Fecha Nacimiento': s.Fecha_nacimiento ? new Date(s.Fecha_nacimiento).toLocaleDateString('es-PE') : '',
        Teléfono: s.Telefono || '',
        Dirección: s.Direccion || '',
        'Fecha Ingreso': s.Fecha_ingreso ? new Date(s.Fecha_ingreso).toLocaleDateString('es-PE') : '',
        Estado: ESTADO_MAP[s.Estado] || s.Estado,
        'Estado Civil': ESTADO_CIVIL_MAP[s.Estado_Civil] || s.Estado_Civil || '',
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      ws['!cols'] = [
        { wch: 5 }, { wch: 12 }, { wch: 10 }, { wch: 22 }, { wch: 18 },
        { wch: 18 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 30 },
        { wch: 14 }, { wch: 12 }, { wch: 14 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Socios');
      XLSX.writeFile(wb, `socios_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success('Excel exportado correctamente.');
    } catch (e) {
      toast.error('Error al exportar Excel.');
    }
  };

  const handleSort = (column) => {
    setSortConfig((prev) => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortedSocios = [...socios].sort((a, b) => {
    if (!sortConfig.column) return 0;
    const aVal = a[sortConfig.column] || '';
    const bVal = b[sortConfig.column] || '';
    const cmp = String(aVal).localeCompare(String(bVal), 'es-PE');
    return sortConfig.direction === 'asc' ? cmp : -cmp;
  });

  const toggleRow = (id) => setExpandedRow(expandedRow === id ? null : id);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Socios</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Gestión de socios del fondo rotatorio</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExportExcel} className="btn-pill bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center gap-2">
            <FileSpreadsheet size={16} />Excel
          </button>
          <button onClick={handleDownloadLista} disabled={downloadingPdf} className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 flex items-center gap-2">
            <Download size={16} />{downloadingPdf ? 'Descargando...' : 'PDF'}
          </button>
          <Link to="/socios/nuevo" className="btn-pill-primary flex items-center gap-2">
            <Plus size={18} />Nuevo Socio
          </Link>
        </div>
      </motion.div>

      {stats && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {[
            { label: 'Total', value: stats.total || 0, icon: Users, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10 dark:bg-blue-500/20' },
            { label: 'Activos', value: stats.activos || 0, icon: Users, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 dark:bg-emerald-500/20' },
            { label: 'Inactivos', value: stats.inactivos || 0, icon: Users, color: 'text-surface-600 dark:text-surface-400', bg: 'bg-surface-500/10 dark:bg-surface-500/20' },
            { label: 'Retirados', value: stats.retirados || 0, icon: Users, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10 dark:bg-red-500/20' },
            { label: 'Suspendidos', value: stats.suspendidos || 0, icon: Users, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 dark:bg-amber-500/20' },
          ].map((s) => (
            <div key={s.label} className="glass-card p-5">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${s.bg}`}><s.icon size={18} className={s.color} /></div>
                <div><p className="text-xs text-surface-500">{s.label}</p><p className={`text-xl font-bold ${s.color}`}>{s.value}</p></div>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={16} />
              <input type="text" placeholder="Buscar por código, DNI, nombre o apellido..." value={searchInput} onChange={handleSearchChange} className="input-pill w-full pl-12" />
            </div>
            <select value={filtroEstado} onChange={(e) => { setFiltroEstado(e.target.value); setPage(1); }} className="select-soft sm:w-48">
              <option value="">Todos los estados</option>
              <option value="A">Activos</option><option value="I">Inactivos</option><option value="R">Retirados</option><option value="S">Suspendidos</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft">
            <thead>
              <tr>
                <th>Código</th>
                <th onClick={() => handleSort('Nombres')} className="cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-700/50 select-none">
                  <div className="flex items-center gap-1">Socio <SortIcon column="Nombres" sortConfig={sortConfig} /></div>
                </th>
                <th onClick={() => handleSort('Dni')} className="hidden md:table-cell cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-700/50 select-none">
                  <div className="flex items-center gap-1">DNI <SortIcon column="Dni" sortConfig={sortConfig} /></div>
                </th>
                <th className="hidden lg:table-cell">Género</th>
                <th>Estado</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : sortedSocios.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="p-4 rounded-full bg-surface-100 mb-4">
                        <UserPlus size={32} className="text-surface-400" />
                      </div>
                      <p className="text-surface-500 dark:text-surface-400 font-medium mb-1">No se encontraron socios</p>
                      <p className="text-surface-400 dark:text-surface-500 text-sm mb-4">
                        {search ? `No hay resultados para "${search}"` : 'Comience agregando un nuevo socio'}
                      </p>
                      {!search && (
                        <Link to="/socios/nuevo" className="btn-pill-primary flex items-center gap-2 text-sm">
                          <Plus size={16} />Crear Socio
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : sortedSocios.map((socio) => (
                <Fragment key={socio.idSocio}>
                  <tr className={expandedRow === socio.idSocio ? 'bg-primary-50/30 dark:bg-primary-900/10' : ''}>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleRow(socio.idSocio)} className="p-0.5 text-surface-400 hover:text-primary-500 transition-colors">
                          {expandedRow === socio.idSocio ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                        <span className="font-mono text-sm font-medium text-primary-600">{socio.Codigo}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className={`h-9 w-9 rounded-full ${getAvatarColor(socio.idSocio)} flex items-center justify-center flex-shrink-0`}>
                          <span className="text-white text-xs font-bold">{getInitials(socio.Nombres, socio.Apellido_paterno)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-surface-800 dark:text-surface-200 truncate">
                            <HighlightText text={`${socio.Nombres} ${socio.Apellido_paterno}`} search={search} />
                          </p>
                          {socio.Apellido_materno && (
                            <p className="text-xs text-surface-400 dark:text-surface-500 truncate">
                              <HighlightText text={socio.Apellido_materno} search={search} />
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="hidden md:table-cell text-sm">
                      <HighlightText text={socio.Dni} search={search} />
                    </td>
                    <td className="hidden lg:table-cell text-sm">{GENDERO_MAP[socio.Genero] || socio.Genero || '-'}</td>
                    <td><span className={`${ESTADO_BADGE[socio.Estado] || 'badge-neutral'}`}>{ESTADO_MAP[socio.Estado] || socio.Estado}</span></td>
                    <td>
                      <div className="flex items-center justify-center gap-1">
                        <Link to={`/socios/${socio.idSocio}`} className="p-2 text-surface-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all" title="Ver"><Eye size={16} /></Link>
                        <Link to={`/socios/${socio.idSocio}/editar`} className="p-2 text-surface-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-xl transition-all" title="Editar"><Edit2 size={16} /></Link>
                        {isAdmin && (
                          <button onClick={() => handleDelete(socio.idSocio, `${socio.Nombres} ${socio.Apellido_paterno}`)} className="p-2 text-surface-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all" title="Eliminar"><Trash2 size={16} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                  <AnimatePresence>
                    {expandedRow === socio.idSocio && (
                      <tr>
                        <td colSpan="6" className="p-0">
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 py-4 bg-primary-50/20 dark:bg-primary-900/10 border-t border-primary-100/40 dark:border-primary-800/30">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="flex items-center gap-2">
                                  <Phone size={14} className="text-surface-400" />
                                  <div>
                                    <p className="text-xs text-surface-500 dark:text-surface-400">Teléfono</p>
                                    {socio.Telefono ? (
                                      <a href={`tel:+51${socio.Telefono}`} className="text-sm font-medium text-primary-600 hover:text-primary-700">{socio.Telefono}</a>
                                    ) : (
                                      <p className="text-sm text-surface-400">-</p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <MapPin size={14} className="text-surface-400" />
                                  <div>
                                    <p className="text-xs text-surface-500 dark:text-surface-400">Dirección</p>
                                    {socio.Direccion ? (
                                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(socio.Direccion + ', Peru')}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary-600 hover:text-primary-700">{socio.Direccion}</a>
                                    ) : (
                                      <p className="text-sm text-surface-400">-</p>
                                    )}
                                  </div>
                                </div>
                                <div>
                                  <p className="text-xs text-surface-500 dark:text-surface-400">Estado Civil</p>
                                  <p className="text-sm font-medium text-surface-700 dark:text-surface-300">{ESTADO_CIVIL_MAP[socio.Estado_Civil] || socio.Estado_Civil || '-'}</p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </Fragment>
              ))}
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
      </motion.div>

      <ConfirmationModal
        isOpen={confirmDelete.open}
        title="Eliminar socio"
        message={`¿Está seguro de eliminar a ${confirmDelete.socio?.nombre || ''}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        type="danger"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteSocio}
        onCancel={() => setConfirmDelete({ open: false, socio: null, loading: false })}
      />
    </div>
  );
};

export default SociosPage;
