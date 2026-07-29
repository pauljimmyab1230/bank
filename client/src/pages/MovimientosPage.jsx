import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Filter, RefreshCw, FileSpreadsheet, Activity } from 'lucide-react';
import * as XLSX from 'xlsx';
import movimientosService from '../services/movimientosService';
import { useAppToast } from '../context/ToastContext';

const ORIGEN_STYLES = {
  APORTE: 'badge-success',
  PRESTAMO: 'badge-info',
  PAGO: 'badge-info',
  GASTO: 'badge-danger'
};

const TIPO_STYLES = {
  INGRESO: 'badge-success',
  EGRESO: 'badge-danger'
};

const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-surface-200 rounded-full w-16" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-surface-200 rounded-full w-16" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-40" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-24" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-24" /></td>
  </tr>
);

const MovimientosPage = () => {
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroOrigen, setFiltroOrigen] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [saldoActual, setSaldoActual] = useState(null);
  const [resumen, setResumen] = useState(null);
  const toast = useAppToast();

  const loadMovimientos = useCallback(async () => {
    try {
      setLoading(true);
      const data = await movimientosService.getAll({ page, limit: 15, tipo: filtroTipo, origen: filtroOrigen });
      setMovimientos(data.movimientos || data);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (error) {
      setMovimientos([]);
    } finally {
      setLoading(false);
    }
  }, [page, filtroTipo, filtroOrigen]);

  const loadSaldo = useCallback(async () => {
    try {
      const data = await movimientosService.getSaldoActual();
      setSaldoActual(data);
    } catch (error) {}
  }, []);

  const loadResumen = useCallback(async () => {
    try {
      const data = await movimientosService.getResumen();
      setResumen(data);
    } catch (error) {}
  }, []);

  useEffect(() => { loadMovimientos(); }, [loadMovimientos]);
  useEffect(() => { loadSaldo(); }, [loadSaldo]);
  useEffect(() => { loadResumen(); }, [loadResumen]);

  const handleRefresh = () => {
    loadMovimientos();
    loadSaldo();
    loadResumen();
    toast.info('Movimientos actualizados.');
  };

  const handleExportExcel = async () => {
    try {
      const data = await movimientosService.getAll({ page: 1, limit: 9999, tipo: filtroTipo, origen: filtroOrigen });
      const rows = data?.movimientos || [];
      const exportData = rows.map((m, i) => ({
        '#': i + 1,
        Fecha: m.fecha_movimiento ? new Date(m.fecha_movimiento).toLocaleDateString('es-PE') : '',
        Tipo: m.tipo || '',
        Origen: m.Origen || '',
        Concepto: m.concepto || '',
        Monto: Number(m.monto || 0),
        'Saldo Caja': Number(m.SaldoCaja || 0),
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      ws['!cols'] = [{ wch: 5 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 35 }, { wch: 14 }, { wch: 14 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Movimientos');
      XLSX.writeFile(wb, `movimientos_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success('Excel exportado correctamente.');
    } catch (e) {
      toast.error('Error al exportar Excel.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Movimientos de Caja</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Historial de ingresos y egresos del fondo</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExportExcel} className="btn-pill bg-emerald-50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 flex items-center gap-2">
            <FileSpreadsheet size={16} />Excel
          </button>
          <button onClick={handleRefresh} className="btn-pill-secondary flex items-center gap-2">
            <RefreshCw size={18} />Actualizar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-5">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 p-3"><DollarSign size={24} className="text-emerald-600 dark:text-emerald-400" /></div>
            <div>
              <p className="text-xs text-surface-500 dark:text-surface-400">Saldo Actual de Caja</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                S/ {Number(saldoActual?.saldo || saldoActual?.SaldoCaja || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-green-500/10 dark:bg-green-500/20 p-3"><TrendingUp size={24} className="text-green-600 dark:text-green-400" /></div>
            <div>
              <p className="text-xs text-surface-500 dark:text-surface-400">Total Ingresos</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                S/ {Number(resumen?.total_ingresos || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-red-500/10 dark:bg-red-500/20 p-3"><TrendingDown size={24} className="text-red-600 dark:text-red-400" /></div>
            <div>
              <p className="text-xs text-surface-500 dark:text-surface-400">Total Egresos</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                S/ {Number(resumen?.total_egresos || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {resumen && (
        <div className="glass-card p-5">
          <h3 className="text-xs font-medium text-surface-500 dark:text-surface-400 uppercase mb-3">Resumen por Origen</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Aportes', value: resumen?.aportes || 0, color: 'green', icon: ArrowDownRight },
              { label: 'Préstamos', value: resumen?.prestamos || 0, color: 'blue', icon: ArrowDownRight },
              { label: 'Pagos Cuotas', value: resumen?.pagos || 0, color: 'emerald', icon: ArrowDownRight },
              { label: 'Gastos', value: resumen?.gastos || 0, color: 'red', icon: ArrowUpRight },
            ].map((item) => (
              <div key={item.label} className={`flex items-center justify-between p-3 bg-${item.color}-50 rounded-xl`}>
                <div className="flex items-center gap-2">
                  <item.icon size={16} className={`text-${item.color}-600`} />
                  <span className="text-sm text-surface-700 dark:text-surface-300">{item.label}</span>
                </div>
                <span className={`text-sm font-semibold text-${item.color}-600`}>
                  S/ {Number(item.value).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-surface-400 dark:text-surface-500" />
            <select value={filtroTipo} onChange={(e) => { setFiltroTipo(e.target.value); setPage(1); }} className="select-soft">
              <option value="">Todos los tipos</option>
              <option value="INGRESO">Ingresos</option>
              <option value="EGRESO">Egresos</option>
            </select>
            <select value={filtroOrigen} onChange={(e) => { setFiltroOrigen(e.target.value); setPage(1); }} className="select-soft">
              <option value="">Todos los orígenes</option>
              <option value="APORTE">Aportes</option>
              <option value="PRESTAMO">Préstamos</option>
              <option value="PAGO">Pagos</option>
              <option value="GASTO">Gastos</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Fecha</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Tipo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Origen</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Concepto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Monto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Saldo Caja</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
              ) : movimientos.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="p-4 rounded-full bg-surface-100 dark:bg-surface-700/50 mb-4">
                        <Activity size={32} className="text-surface-400 dark:text-surface-500" />
                      </div>
                      <p className="text-surface-500 dark:text-surface-400 font-medium mb-1">No se encontraron movimientos</p>
                      <p className="text-surface-400 dark:text-surface-500 text-sm">
                        {filtroTipo || filtroOrigen ? 'Pruebe con otros filtros' : 'No hay movimientos registrados en caja'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                movimientos.map((mov) => (
                  <tr key={mov.idMovimientoCaja} className="hover:bg-surface-50 dark:hover:bg-surface-700/30 transition-colors">
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">
                      {mov.fecha_movimiento ? new Date(mov.fecha_movimiento).toLocaleDateString('es-PE') : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${TIPO_STYLES[mov.tipo] || 'badge-info'}`}>
                        {mov.tipo === 'INGRESO' ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
                        {mov.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${ORIGEN_STYLES[mov.Origen] || 'badge-info'}`}>
                        {mov.Origen}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300 max-w-xs truncate">{mov.concepto || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-semibold ${mov.tipo === 'INGRESO' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {mov.tipo === 'INGRESO' ? '+' : '-'} S/ {Number(mov.monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-surface-800 dark:text-surface-200">
                      S/ {Number(mov.SaldoCaja || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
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
              Mostrando {((pagination.page - 1) * 15) + 1} a {Math.min(pagination.page * 15, pagination.total)} de {pagination.total}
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
    </motion.div>
  );
};

export default MovimientosPage;
