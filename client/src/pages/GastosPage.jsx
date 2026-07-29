import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, DollarSign, Filter, FileText, TrendingDown, Receipt, AlertCircle, Search, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import gastosService from '../services/gastosService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'YAPE', label: 'Yape' },
  { value: 'PLIN', label: 'Plin' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'DEPOSITO', label: 'Depósito' }
];

const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-36" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-28" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-16" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-surface-200 rounded-full w-16" /></td>
    <td className="px-4 py-3"><div className="flex justify-center gap-1"><div className="h-7 w-7 bg-surface-200 rounded-xl" /><div className="h-7 w-7 bg-surface-200 rounded-xl" /><div className="h-7 w-7 bg-surface-200 rounded-xl" /></div></td>
  </tr>
);

const GastosPage = () => {
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filtroMetodo, setFiltroMetodo] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaDebounced, setBusquedaDebounced] = useState('');
  const debounceRef = useRef(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, gasto: null, loading: false });
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.Rol === 'ADMINISTRADOR';
  const toast = useAppToast();

  const handleSearch = (e) => {
    const value = e.target.value;
    setBusqueda(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setBusquedaDebounced(value); setPage(1); }, 300);
  };

  const loadGastos = useCallback(async () => {
    try {
      setLoading(true);
      const data = await gastosService.getAll({
        page, limit: 10, metodo_pago: filtroMetodo, estado: filtroEstado, search: busquedaDebounced
      });
      setGastos(data.gastos);
      setPagination(data.pagination);
    } catch (error) {
      setGastos([]);
    } finally {
      setLoading(false);
    }
  }, [page, filtroMetodo, filtroEstado, busquedaDebounced]);

  const loadStats = useCallback(async () => {
    try {
      const data = await gastosService.getEstadisticas();
      setStats(data);
    } catch (error) {}
  }, []);

  useEffect(() => { loadGastos(); }, [loadGastos]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleDelete = (id, concepto) => {
    if (!isAdmin) return;
    setConfirmDelete({ open: true, gasto: { id, concepto }, loading: false });
  };

  const confirmDeleteGasto = async () => {
    const { gasto } = confirmDelete;
    if (!gasto) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await gastosService.delete(gasto.id);
      toast.success(`Gasto "${gasto.concepto}" eliminado.`);
      setConfirmDelete({ open: false, gasto: null, loading: false });
      loadGastos();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar gasto');
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleExportExcel = async () => {
    try {
      const data = await gastosService.getAll({ page: 1, limit: 9999, metodo_pago: filtroMetodo, estado: filtroEstado, search: busquedaDebounced });
      const rows = data?.gastos || [];
      const exportData = rows.map((g, i) => ({
        '#': i + 1,
        Fecha: g.fecha_gasto ? new Date(g.fecha_gasto).toLocaleDateString('es-PE') : '',
        Concepto: g.Concepto || '',
        Descripción: g.Descripcion || '',
        Monto: Number(g.Monto || 0),
        Método: g.Metodo_pago || '',
        Comprobante: g.Numero_comprobante || '',
        'N° Operación': g.numero_operacion || '',
        Estado: g.estado || '',
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      ws['!cols'] = [
        { wch: 5 }, { wch: 14 }, { wch: 30 }, { wch: 30 },
        { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 12 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Gastos');
      XLSX.writeFile(wb, `gastos_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success('Excel exportado correctamente.');
    } catch (e) {
      toast.error('Error al exportar Excel.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Gastos</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Registro de egresos del fondo rotatorio</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExportExcel} className="btn-pill bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 flex items-center gap-2">
            <FileSpreadsheet size={16} />Excel
          </button>
          <Link to="/gastos/nuevo" className="btn-pill-primary flex items-center gap-2">
            <Plus size={18} />Registrar Gasto
          </Link>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Gastos', value: stats.total_gastos || 0, icon: TrendingDown, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10 dark:bg-red-500/20' },
            { label: 'Monto Total', value: `S/ ${Number(stats.monto_total || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`, icon: DollarSign, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10 dark:bg-red-500/20' },
            { label: 'Registrados', value: stats.gastos_registrados || stats.total_gastos || 0, icon: Receipt, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 dark:bg-emerald-500/20' },
            { label: 'Anulados', value: stats.gastos_anulados || 0, icon: AlertCircle, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 dark:bg-amber-500/20' },
          ].map((s) => (
            <div key={s.label} className="glass-card p-5">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${s.bg}`}><s.icon size={18} className={s.color} /></div>
                <div><p className="text-xs text-surface-500 dark:text-surface-400">{s.label}</p><p className={`text-xl font-bold ${s.color}`}>{s.value}</p></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500 pointer-events-none" />
              <input type="text" placeholder="Buscar por concepto..." value={busqueda} onChange={handleSearch} className="input-pill w-full pl-9" />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-surface-400 dark:text-surface-500" />
              <select value={filtroMetodo} onChange={(e) => { setFiltroMetodo(e.target.value); setPage(1); }} className="select-soft">
                <option value="">Todos los métodos</option>
                {METODOS_PAGO.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select value={filtroEstado} onChange={(e) => { setFiltroEstado(e.target.value); setPage(1); }} className="select-soft">
                <option value="">Todos los estados</option>
                <option value="REGISTRADO">Registrados</option>
                <option value="ANULADO">Anulados</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Fecha</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Concepto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Descripción</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Monto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Método</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Comprobante</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : gastos.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="p-4 rounded-full bg-surface-100 dark:bg-surface-700/50 mb-4">
                        <TrendingDown size={32} className="text-surface-400 dark:text-surface-500" />
                      </div>
                      <p className="text-surface-500 dark:text-surface-400 font-medium mb-1">No se encontraron gastos</p>
                      <p className="text-surface-400 dark:text-surface-500 text-sm mb-4">
                        {(busquedaDebounced || filtroMetodo || filtroEstado) ? 'Pruebe con otros filtros de búsqueda' : 'Comience registrando un nuevo gasto'}
                      </p>
                      {!busquedaDebounced && !filtroMetodo && !filtroEstado && (
                        <Link to="/gastos/nuevo" className="btn-pill-primary flex items-center gap-2 text-sm">
                          <Plus size={16} />Registrar Gasto
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                gastos.map((gasto) => (
                  <tr key={gasto.idGasto} className="hover:bg-surface-50 dark:hover:bg-surface-700/30 transition-colors">
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">
                      {gasto.fecha_gasto ? new Date(gasto.fecha_gasto).toLocaleDateString('es-PE') : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-red-500/10 dark:bg-red-500/20"><TrendingDown size={14} className="text-red-500" /></div>
                        <span className="text-sm font-medium text-surface-800 dark:text-surface-200">{gasto.Concepto}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-500 dark:text-surface-400 max-w-xs truncate">{gasto.Descripcion || '-'}</td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-semibold text-red-600 dark:text-red-400">S/ {Number(gasto.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">{gasto.Metodo_pago}</td>
                    <td className="px-4 py-3 text-sm text-surface-500 dark:text-surface-400">{gasto.Numero_comprobante || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${gasto.estado === 'REGISTRADO' ? 'badge-success' : 'badge-danger'}`}>
                        {gasto.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {isAdmin && (
                          <>
                            <Link to={`/gastos/${gasto.idGasto}/editar`} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors" title="Editar">
                              <Edit2 size={16} />
                            </Link>
                            <button onClick={() => handleDelete(gasto.idGasto, gasto.Concepto)} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Eliminar">
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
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
        title="Eliminar gasto"
        message={`¿Está seguro de eliminar el gasto "${confirmDelete.gasto?.concepto}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        type="danger"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteGasto}
        onCancel={() => setConfirmDelete({ open: false, gasto: null, loading: false })}
      />
    </motion.div>
  );
};

export default GastosPage;
