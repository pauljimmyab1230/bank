import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, Edit2, Trash2, Users, Shield, X, Save, Eye, EyeOff } from 'lucide-react';
import usuariosService from '../services/usuariosService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const ROL_MAP = {
  ADMINISTRADOR: 'Administrador',
  PRESIDENTE: 'Presidente',
  TESORERO: 'Tesorero',
  SECRETARIO: 'Secretario'
};

const ROL_COLORS = {
  ADMINISTRADOR: 'badge-info',
  PRESIDENTE: 'badge-info',
  TESORERO: 'badge-success',
  SECRETARIO: 'badge-warning'
};

const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="h-9 w-9 bg-surface-200 rounded-full" /><div><div className="h-4 bg-surface-200 rounded w-32 mb-1" /><div className="h-3 bg-surface-200 rounded w-20" /></div></div></td>
    <td className="px-4 py-3"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 bg-surface-200 rounded w-36" /></td>
    <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 bg-surface-200 rounded w-20" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-surface-200 rounded-full w-20" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-surface-200 rounded-full w-14" /></td>
    <td className="px-4 py-3"><div className="flex justify-center gap-1"><div className="h-7 w-7 bg-surface-200 rounded-xl" /><div className="h-7 w-7 bg-surface-200 rounded-xl" /></div></td>
  </tr>
);

const UsuariosPage = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');
  const debounceRef = useRef(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [showModal, setShowModal] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    Nombres: '', Apellido_paterno: '', Apellido_materno: '',
    username: '', password: '', correo: '', telefono: '',
    Rol: 'SECRETARIO', Estado: 'A'
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmDelete, setConfirmDelete] = useState({ open: false, usuario: null, loading: false });
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.Rol === 'ADMINISTRADOR';
  const toast = useAppToast();

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setSearchDebounced(value); setPage(1); }, 300);
  };

  const loadUsuarios = useCallback(async () => {
    try {
      setLoading(true);
      const data = await usuariosService.getAll({ page, limit: 10, search: searchDebounced });
      if (data && data.usuarios) {
        setUsuarios(data.usuarios);
        setPagination(data.pagination);
      } else if (Array.isArray(data)) {
        setUsuarios(data);
        setPagination({ page: 1, pages: 1, total: data.length });
      }
    } catch (error) {
      setUsuarios([]);
    } finally {
      setLoading(false);
    }
  }, [page, searchDebounced]);

  useEffect(() => { loadUsuarios(); }, [loadUsuarios]);

  const openCreateModal = () => {
    setEditingUsuario(null);
    setFormData({ Nombres: '', Apellido_paterno: '', Apellido_materno: '', username: '', password: '', correo: '', telefono: '', Rol: 'SECRETARIO', Estado: 'A' });
    setFormError('');
    setShowPassword(false);
    setShowModal(true);
  };

  const openEditModal = (usuario) => {
    setEditingUsuario(usuario);
    setFormData({
      Nombres: usuario.Nombres || '', Apellido_paterno: usuario.Apellido_paterno || '',
      Apellido_materno: usuario.Apellido_materno || '', username: usuario.username || '',
      password: '', correo: usuario.correo || '', telefono: usuario.telefono || '',
      Rol: usuario.Rol || 'SECRETARIO', Estado: usuario.Estado || 'A'
    });
    setFormError('');
    setShowPassword(false);
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditingUsuario(null); setFormError(''); };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = { ...formData };
      if (editingUsuario && !payload.password) delete payload.password;
      if (editingUsuario) {
        await usuariosService.update(editingUsuario.idUsuario, payload);
        toast.success('Usuario actualizado correctamente.');
      } else {
        await usuariosService.create(payload);
        toast.success('Usuario creado correctamente.');
      }
      closeModal();
      loadUsuarios();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al guardar el usuario';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id, nombre) => {
    if (!isAdmin) return;
    setConfirmDelete({ open: true, usuario: { id, nombre }, loading: false });
  };

  const confirmDeleteUsuario = async () => {
    const { usuario } = confirmDelete;
    if (!usuario) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await usuariosService.delete(usuario.id);
      toast.success(`Usuario "${usuario.nombre}" eliminado.`);
      setConfirmDelete({ open: false, usuario: null, loading: false });
      loadUsuarios();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar usuario');
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  const getInitials = (nombres, apellido) => {
    return ((nombres || '').charAt(0) + (apellido || '').charAt(0)).toUpperCase() || '?';
  };

  const AVATAR_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-indigo-500', 'bg-pink-500'];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Usuarios</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Gestión de usuarios del sistema</p>
        </div>
        <button onClick={openCreateModal} className="btn-pill-primary flex items-center gap-2">
          <Plus size={20} />Nuevo Usuario
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500 pointer-events-none" size={16} />
            <input type="text" placeholder="Buscar por nombre, usuario o correo..." value={search} onChange={handleSearch} className="input-pill w-full pl-9" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Nombre</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Usuario</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase hidden md:table-cell">Correo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase hidden lg:table-cell">Teléfono</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Rol</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : usuarios.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="p-4 rounded-full bg-surface-100 dark:bg-surface-700/50 mb-4">
                        <Users size={32} className="text-surface-400 dark:text-surface-500" />
                      </div>
                      <p className="text-surface-500 dark:text-surface-400 font-medium mb-1">No se encontraron usuarios</p>
                      <p className="text-surface-400 dark:text-surface-500 text-sm mb-4">
                        {searchDebounced ? 'Pruebe con otra búsqueda' : 'Cree el primer usuario'}
                      </p>
                      {!searchDebounced && (
                        <button onClick={openCreateModal} className="btn-pill-primary flex items-center gap-2 text-sm">
                          <Plus size={16} />Nuevo Usuario
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                usuarios.map((usuario) => (
                  <tr key={usuario.idUsuario} className="hover:bg-surface-50 dark:hover:bg-surface-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`h-9 w-9 rounded-full ${AVATAR_COLORS[(usuario.idUsuario || 0) % AVATAR_COLORS.length]} flex items-center justify-center flex-shrink-0`}>
                          <span className="text-white text-xs font-bold">{getInitials(usuario.Nombres, usuario.Apellido_paterno)}</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-surface-800 dark:text-surface-200">{usuario.Nombres} {usuario.Apellido_paterno} {usuario.Apellido_materno || ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-700 dark:text-surface-300 font-mono">{usuario.username}</td>
                    <td className="px-4 py-3 text-sm text-surface-500 dark:text-surface-400 hidden md:table-cell">{usuario.correo || '-'}</td>
                    <td className="px-4 py-3 text-sm text-surface-500 dark:text-surface-400 hidden lg:table-cell">{usuario.telefono || '-'}</td>
                    <td className="px-4 py-3"><span className={ROL_COLORS[usuario.Rol] || 'badge-neutral'}>{ROL_MAP[usuario.Rol] || usuario.Rol}</span></td>
                    <td className="px-4 py-3"><span className={usuario.Estado === 'A' ? 'badge-success' : 'badge-danger'}>{usuario.Estado === 'A' ? 'Activo' : 'Inactivo'}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEditModal(usuario)} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors" title="Editar">
                          <Edit2 size={16} />
                        </button>
                        {isAdmin && (
                          <button onClick={() => handleDelete(usuario.idUsuario, `${usuario.Nombres} ${usuario.Apellido_paterno}`)} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Eliminar">
                            <Trash2 size={16} />
                          </button>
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4">
          <div className="glass-card rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-surface-100/60 dark:border-surface-700/50">
              <div className="flex items-center gap-3">
                <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-lg"><Shield size={20} className="text-primary-600 dark:text-primary-400" /></div>
                <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200">{editingUsuario ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-surface-600 hover:bg-surface-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formError && (
                <div className="bg-red-50/80 border border-red-200/60 text-red-600 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400 px-4 py-3 rounded-xl text-sm">{formError}</div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Nombres *</label>
                  <input type="text" name="Nombres" value={formData.Nombres} onChange={handleChange} className="input-soft w-full" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Apellido Paterno *</label>
                  <input type="text" name="Apellido_paterno" value={formData.Apellido_paterno} onChange={handleChange} className="input-soft w-full" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Apellido Materno</label>
                  <input type="text" name="Apellido_materno" value={formData.Apellido_materno} onChange={handleChange} className="input-soft w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Username *</label>
                  <input type="text" name="username" value={formData.username} onChange={handleChange} className="input-soft w-full" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Contraseña {editingUsuario ? '(dejar vacío para no cambiar)' : '*'}</label>
                  <div className="relative">
                    <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} className="input-soft w-full pr-10" required={!editingUsuario} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500 hover:text-surface-600">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Correo</label>
                  <input type="email" name="correo" value={formData.correo} onChange={handleChange} className="input-soft w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Teléfono</label>
                  <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} className="input-soft w-full" maxLength={9} inputMode="numeric" pattern="[0-9]*" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Rol *</label>
                  <select name="Rol" value={formData.Rol} onChange={handleChange} className="select-soft w-full" required>
                    <option value="ADMINISTRADOR">Administrador</option>
                    <option value="PRESIDENTE">Presidente</option>
                    <option value="TESORERO">Tesorero</option>
                    <option value="SECRETARIO">Secretario</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">Estado</label>
                <select name="Estado" value={formData.Estado} onChange={handleChange} className="select-soft w-full">
                  <option value="A">Activo</option>
                  <option value="I">Inactivo</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-surface-100/60 dark:border-surface-700/50">
                <button type="button" onClick={closeModal} className="btn-pill-secondary">Cancelar</button>
                <button type="submit" disabled={saving} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  {saving ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  ) : (
                    <><Save size={18} />{editingUsuario ? 'Actualizar' : 'Crear Usuario'}</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={confirmDelete.open}
        title="Eliminar usuario"
        message={`¿Está seguro de eliminar al usuario "${confirmDelete.usuario?.nombre}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        type="danger"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteUsuario}
        onCancel={() => setConfirmDelete({ open: false, usuario: null, loading: false })}
      />
    </motion.div>
  );
};

export default UsuariosPage;
