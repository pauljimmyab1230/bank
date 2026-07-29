import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Save, ArrowLeft } from 'lucide-react';
import reunionesService from '../services/reunionesService';
import { useAppToast } from '../context/ToastContext';

const ReunionFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const toast = useAppToast();

  const [formData, setFormData] = useState({
    Numero: '', Fecha: '', hora_inicio: '', hora_fin: '',
    Lugar: '', Tipo: 'ORDINARIA', titulo: '', Descripcion: '', Estado: 'PROGRAMADA'
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEditing) loadReunion();
  }, [isEditing, id]);

  const loadReunion = async () => {
    try {
      setLoadingData(true);
      const reunion = await reunionesService.getById(id);
      const formatTime = (val) => {
        if (!val) return '';
        if (typeof val === 'string' && val.includes('T')) {
          return new Date(val).toISOString().substring(11, 16);
        }
        return String(val).substring(0, 5);
      };
      setFormData({
        Numero: reunion.Numero || '',
        Fecha: reunion.Fecha ? reunion.Fecha.split('T')[0] : '',
        hora_inicio: formatTime(reunion.hora_inicio),
        hora_fin: formatTime(reunion.hora_fin),
        Lugar: reunion.Lugar || '',
        Tipo: reunion.Tipo || 'ORDINARIA',
        titulo: reunion.titulo || '',
        Descripcion: reunion.Descripcion || '',
        Estado: reunion.Estado || 'PROGRAMADA'
      });
    } catch (error) {
      setError('Error al cargar reunión');
      toast.error('Error al cargar datos de la reunión.');
    } finally {
      setLoadingData(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = { ...formData };
    if (payload.hora_inicio && !payload.hora_inicio.includes(':')) {
      payload.hora_inicio = payload.hora_inicio;
    }

    try {
      if (isEditing) {
        await reunionesService.update(id, payload);
        toast.success('Reunión actualizada correctamente.');
      } else {
        await reunionesService.create(payload);
        toast.success('Reunión creada correctamente.');
      }
      navigate('/reuniones');
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al guardar reunión';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/reuniones')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">
          {isEditing ? 'Editar Reunión' : 'Nueva Reunión'}
        </h1>
      </div>

      {error && (
        <div className="bg-red-50/80 border border-red-200/60 text-red-600 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400 px-4 py-3 rounded-xl mb-6">
          {error}
        </div>
      )}

      {loadingData ? (
        <div className="glass-card p-6 text-center text-surface-500 dark:text-surface-400">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary-500 border-t-transparent mx-auto mb-2"></div>
          Cargando datos de la reunión...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-card p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Número</label>
              <input type="text" name="Numero" value={formData.Numero} onChange={handleChange} className="input-soft" readOnly={isEditing} disabled={!isEditing} placeholder={isEditing ? '' : 'Se genera automáticamente'} />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Fecha *</label>
              <input type="date" name="Fecha" value={formData.Fecha} onChange={handleChange} lang="es" className="input-soft" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Tipo *</label>
              <select name="Tipo" value={formData.Tipo} onChange={handleChange} className="select-soft" required>
                <option value="ORDINARIA">Ordinaria</option>
                <option value="EXTRAORDINARIA">Extraordinaria</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Hora Inicio</label>
              <input type="time" name="hora_inicio" value={formData.hora_inicio} onChange={handleChange} className="input-soft" />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Hora Fin</label>
              <input type="time" name="hora_fin" value={formData.hora_fin} onChange={handleChange} className="input-soft" />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Estado *</label>
              <select name="Estado" value={formData.Estado} onChange={handleChange} className="select-soft" required>
                <option value="PROGRAMADA">Programada</option>
                <option value="REALIZADA">Realizada</option>
                <option value="CANCELADA">Cancelada</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Título *</label>
              <input type="text" name="titulo" value={formData.titulo} onChange={handleChange} className="input-soft" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Lugar</label>
              <input type="text" name="Lugar" value={formData.Lugar} onChange={handleChange} className="input-soft" />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Descripción</label>
              <textarea name="Descripcion" value={formData.Descripcion} onChange={handleChange} rows="4" className="input-soft w-full resize-none" />
            </div>
          </div>

          <div className="flex justify-end gap-4 mt-6 pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
            <button type="button" onClick={() => navigate('/reuniones')} className="btn-pill-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50">
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <Save size={20} />
                  {isEditing ? 'Actualizar' : 'Guardar'}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </motion.div>
  );
};

export default ReunionFormPage;
