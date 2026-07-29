import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, Eye, Filter, FileText } from 'lucide-react';
import actasService from '../services/actasService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-8" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-40" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-surface-200 rounded-full w-20 mx-auto" /></td>
    <td className="px-4 py-3"><div className="flex justify-center gap-1"><div className="h-7 w-7 bg-surface-200 rounded-xl" /><div className="h-7 w-7 bg-surface-200 rounded-xl" /></div></td>
  </tr>
);

const ActasPage = () => {
  const [actas, setActas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, acta: null, loading: false });
  const [confirmEstado, setConfirmEstado] = useState({ open: false, data: null, loading: false });
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.Rol === 'ADMINISTRADOR';
  const toast = useAppToast();

  const loadActas = useCallback(async () => {
    try {
      setLoading(true);
      const data = await actasService.getAll({ page, limit: 10, estado: filtroEstado || undefined });
      setActas(data.actas || data);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (error) {
      setActas([]);
    } finally {
      setLoading(false);
    }
  }, [page, filtroEstado]);

  useEffect(() => { loadActas(); }, [loadActas]);

  const handleDelete = (id, titulo) => {
    if (!isAdmin) return;
    setConfirmDelete({ open: true, acta: { id, titulo }, loading: false });
  };

  const confirmDeleteActa = async () => {
    const { acta } = confirmDelete;
    if (!acta) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await actasService.delete(acta.id);
      toast.success(`Acta "${acta.titulo}" eliminada.`);
      setConfirmDelete({ open: false, acta: null, loading: false });
      loadActas();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar acta');
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleChangeEstado = (id, estado) => {
    setConfirmEstado({ open: true, data: { id, estado }, loading: false });
  };

  const confirmChangeEstado = async () => {
    const { data } = confirmEstado;
    if (!data) return;
    setConfirmEstado((prev) => ({ ...prev, loading: true }));
    try {
      await actasService.updateEstado(data.id, data.estado);
      toast.success(`Estado cambiado a "${data.estado}".`);
      setConfirmEstado({ open: false, data: null, loading: false });
      loadActas();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al cambiar estado');
      setConfirmEstado((prev) => ({ ...prev, loading: false }));
    }
  };

  const getEstadoBadge = (estado) => {
    const styles = { BORRADOR: 'badge-warning', APROBADA: 'badge-success', ANULADA: 'badge-danger' };
    return <span className={`${styles[estado] || 'badge-warning'}`}>{estado}</span>;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Actas</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Actas de reuniones del comité</p>
        </div>
        <Link to="/actas/nueva" className="btn-pill-primary flex items-center gap-2">
          <Plus size={20} />Nueva Acta
        </Link>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-surface-400 dark:text-surface-500" />
            <select value={filtroEstado} onChange={(e) => { setFiltroEstado(e.target.value); setPage(1); }} className="select-soft">
              <option value="">Todos los estados</option>
              <option value="BORRADOR">Borrador</option>
              <option value="APROBADA">Aprobada</option>
              <option value="ANULADA">Anulada</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">N°</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Fecha</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Título</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : actas.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="p-4 rounded-full bg-surface-100 dark:bg-surface-700/50 mb-4">
                        <FileText size={32} className="text-surface-400 dark:text-surface-500" />
                      </div>
                      <p className="text-surface-500 dark:text-surface-400 font-medium mb-1">No se encontraron actas</p>
                      <p className="text-surface-400 dark:text-surface-500 text-sm mb-4">
                        {filtroEstado ? 'Pruebe con otro filtro' : 'Cree la primera acta'}
                      </p>
                      {!filtroEstado && (
                        <Link to="/actas/nueva" className="btn-pill-primary flex items-center gap-2 text-sm">
                          <Plus size={16} />Nueva Acta
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                actas.map((acta) => (
                  <tr key={acta.idActa} className="hover:bg-surface-50 dark:hover:bg-surface-700/30 transition-colors">
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">{acta.Numero}</td>
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300">
                      {acta.fecha_emision ? new Date(acta.fecha_emision).toLocaleDateString('es-PE') : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-500/10"><FileText size={14} className="text-blue-500" /></div>
                        <span className="text-sm font-medium text-surface-800 dark:text-surface-200">{acta.Titulo || '-'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleChangeEstado(acta.idActa, acta.Estado === 'BORRADOR' ? 'APROBADA' : 'BORRADOR')} title="Cambiar estado">
                        {getEstadoBadge(acta.Estado)}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <Link to={`/actas/${acta.idActa}/editar`} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Ver / Editar">
                          <Eye size={16} />
                        </Link>
                        {isAdmin && (
                          <>
                            <Link to={`/actas/${acta.idActa}/editar`} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors" title="Editar">
                              <Edit2 size={16} />
                            </Link>
                            <button onClick={() => handleDelete(acta.idActa, acta.Titulo)} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Eliminar">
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
        title="Eliminar acta"
        message={`¿Está seguro de eliminar el acta "${confirmDelete.acta?.titulo}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        type="danger"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteActa}
        onCancel={() => setConfirmDelete({ open: false, acta: null, loading: false })}
      />

      <ConfirmationModal
        isOpen={confirmEstado.open}
        title="Cambiar estado"
        message={`¿Cambiar estado a "${confirmEstado.data?.estado}"?`}
        confirmLabel="Confirmar"
        cancelLabel="Cancelar"
        type="warning"
        loading={confirmEstado.loading}
        onConfirm={confirmChangeEstado}
        onCancel={() => setConfirmEstado({ open: false, data: null, loading: false })}
      />
    </motion.div>
  );
};

export default ActasPage;
