import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Save, ArrowLeft } from 'lucide-react';
import actasService from '../services/actasService';
import reunionesService from '../services/reunionesService';
import { useAppToast } from '../context/ToastContext';

const ActaFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const toast = useAppToast();

  const [formData, setFormData] = useState({
    Numero: '', fecha_emision: '', Titulo: '', Contenido: '', Estado: 'BORRADOR', Reunion_idReunion: ''
  });
  const [reuniones, setReuniones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReuniones();
    if (isEditing) loadActa();
  }, [isEditing, id]);

  const loadReuniones = async () => {
    try {
      const data = await reunionesService.getAll({ limit: 100 });
      setReuniones(data.reuniones || data || []);
    } catch (error) {}
  };

  const loadActa = async () => {
    try {
      setLoadingData(true);
      const acta = await actasService.getById(id);
      setFormData({
        Numero: acta.Numero || '',
        fecha_emision: acta.fecha_emision ? acta.fecha_emision.split('T')[0] : '',
        Titulo: acta.Titulo || '',
        Contenido: acta.Contenido || '',
        Estado: acta.Estado || 'BORRADOR',
        Reunion_idReunion: acta.Reunion_idReunion || ''
      });
    } catch (error) {
      setError('Error al cargar acta');
      toast.error('Error al cargar datos del acta.');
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

    try {
      if (isEditing) {
        await actasService.update(id, formData);
        toast.success('Acta actualizada correctamente.');
      } else {
        await actasService.create(formData);
        toast.success('Acta creada correctamente.');
      }
      navigate('/actas');
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al guardar acta';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/actas')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">
          {isEditing ? 'Editar Acta' : 'Nueva Acta'}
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
          Cargando datos del acta...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-card p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Número</label>
              <input type="text" name="Numero" value={formData.Numero} onChange={handleChange} className="input-soft w-full opacity-60 cursor-not-allowed" readOnly={isEditing} disabled={!isEditing} placeholder={isEditing ? '' : 'Se genera automáticamente'} />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Fecha de Emisión *</label>
              <input type="date" name="fecha_emision" value={formData.fecha_emision} onChange={handleChange} lang="es" className="input-soft w-full" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Estado *</label>
              <select name="Estado" value={formData.Estado} onChange={handleChange} className="select-soft w-full" required>
                <option value="BORRADOR">Borrador</option>
                <option value="APROBADA">Aprobada</option>
                <option value="ANULADA">Anulada</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Reunión</label>
              <select name="Reunion_idReunion" value={formData.Reunion_idReunion} onChange={handleChange} className="select-soft w-full">
                <option value="">Seleccionar reunión</option>
                {reuniones.map((r) => (
                  <option key={r.idReunion} value={r.idReunion}>
                    {r.titulo || r.Titulo} - {r.Fecha ? new Date(r.Fecha).toLocaleDateString('es-PE') : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Título *</label>
              <input type="text" name="Titulo" value={formData.Titulo} onChange={handleChange} className="input-soft w-full" required />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Contenido *</label>
              <textarea name="Contenido" value={formData.Contenido} onChange={handleChange} rows="12" className="input-soft w-full min-h-[240px]" required />
            </div>
          </div>

          <div className="flex justify-end gap-4 mt-6 pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
            <button type="button" onClick={() => navigate('/actas')} className="btn-pill-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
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

export default ActaFormPage;
