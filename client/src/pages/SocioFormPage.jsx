import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, User } from 'lucide-react';
import { motion } from 'framer-motion';
import sociosService from '../services/sociosService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const SocioFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const toast = useAppToast();

  const [formData, setFormData] = useState({
    Dni: '', Nombres: '', Apellido_paterno: '', Apellido_materno: '', Genero: '',
    Fecha_nacimiento: '', Telefono: '', Direccion: '', Fecha_ingreso: new Date().toISOString().split('T')[0],
    Estado: 'A', Estado_Civil: ''
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState('');
  const [originalEstado, setOriginalEstado] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false, type: 'warning', title: '', message: '' });

  useEffect(() => { if (isEditing) loadSocio(); }, [id]);

  const loadSocio = async () => {
    try {
      setLoadingData(true);
      const socio = await sociosService.getById(id);
      setFormData({
        Dni: socio.Dni || '', Nombres: socio.Nombres || '', Apellido_paterno: socio.Apellido_paterno || '',
        Apellido_materno: socio.Apellido_materno || '', Genero: socio.Genero || '',
        Fecha_nacimiento: socio.Fecha_nacimiento ? socio.Fecha_nacimiento.split('T')[0] : '',
        Telefono: socio.Telefono || '', Direccion: socio.Direccion || '',
        Fecha_ingreso: socio.Fecha_ingreso ? socio.Fecha_ingreso.split('T')[0] : '',
        Estado: socio.Estado || 'A', Estado_Civil: socio.Estado_Civil || ''
      });
      setCodigo(socio.Codigo || '');
      setOriginalEstado(socio.Estado || 'A');
    } catch { setError('Error al cargar datos del socio'); } finally { setLoadingData(false); }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'Dni' && value !== '' && !/^\d{0,8}$/.test(value)) return;
    if (name === 'Telefono' && value !== '' && !/^\d{0,9}$/.test(value)) return;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const doSave = async () => {
    setLoading(true); setError('');
    try {
      isEditing ? await sociosService.update(id, formData) : await sociosService.create(formData);
      toast.success(isEditing ? 'Socio actualizado.' : 'Socio registrado.');
      navigate('/socios');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el socio');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');

    if (formData.Dni.length !== 8) { setError('El DNI debe tener exactamente 8 dígitos.'); return; }
    if (!formData.Nombres.trim()) { setError('Los nombres son obligatorios.'); return; }
    if (!formData.Apellido_paterno.trim()) { setError('El apellido paterno es obligatorio.'); return; }
    if (formData.Telefono && formData.Telefono.length !== 9) { setError('El teléfono debe tener 9 dígitos.'); return; }

    const isChangingToRetired = isEditing && originalEstado !== 'R' && formData.Estado === 'R';
    const isChangingToSuspended = isEditing && originalEstado !== 'S' && formData.Estado === 'S';

    if (isChangingToRetired) {
      setConfirmState({
        open: true,
        type: 'danger',
        title: 'Marcar como Retirado',
        message: `¿Está seguro de marcar este socio como RETIRADO? Esta acción es significativa y cambiará su estado activo.`,
        confirmLabel: 'Sí, Retirar',
      });
      return;
    }

    if (isChangingToSuspended) {
      setConfirmState({
        open: true,
        type: 'warning',
        title: 'Suspender Socio',
        message: `¿Está seguro de SUSPENDER este socio? No podrá realizar operaciones mientras esté suspendido.`,
        confirmLabel: 'Sí, Suspender',
      });
      return;
    }

    doSave();
  };

  if (loadingData) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent" /></div>;

  const fields = [
    ...(isEditing ? [{ label: 'Código', content: <input type="text" value={codigo} disabled className="input-soft opacity-60 cursor-not-allowed" /> }] : []),
    { label: 'DNI *', content: <input type="text" inputMode="numeric" pattern="\d{8}" name="Dni" value={formData.Dni} onChange={handleChange} className="input-soft" placeholder="8 dígitos numéricos" maxLength={8} required /> },
    { label: 'Nombres *', content: <input type="text" name="Nombres" value={formData.Nombres} onChange={handleChange} className="input-soft" required /> },
    { label: 'Apellido Paterno *', content: <input type="text" name="Apellido_paterno" value={formData.Apellido_paterno} onChange={handleChange} className="input-soft" required /> },
    { label: 'Apellido Materno', content: <input type="text" name="Apellido_materno" value={formData.Apellido_materno} onChange={handleChange} className="input-soft" /> },
    { label: 'Género', content: <select name="Genero" value={formData.Genero} onChange={handleChange} className="select-soft"><option value="">Seleccionar</option><option value="M">Masculino</option><option value="F">Femenino</option></select> },
    { label: 'Fecha de Nacimiento', content: <input type="date" name="Fecha_nacimiento" value={formData.Fecha_nacimiento} onChange={handleChange} className="input-soft" /> },
    { label: 'Estado Civil', content: <select name="Estado_Civil" value={formData.Estado_Civil} onChange={handleChange} className="select-soft"><option value="">Seleccionar</option><option value="S">Soltero/a</option><option value="C">Casado/a</option><option value="D">Divorciado/a</option><option value="V">Viudo/a</option><option value="U">Unión Libre</option></select> },
    { label: 'Teléfono', content: <input type="tel" inputMode="numeric" pattern="\d{9}" name="Telefono" value={formData.Telefono} onChange={handleChange} className="input-soft" placeholder="9 dígitos numéricos" maxLength={9} /> },
    { label: 'Fecha de Ingreso *', content: <input type="date" name="Fecha_ingreso" value={formData.Fecha_ingreso} onChange={handleChange} className="input-soft" required /> },
    { label: 'Estado', content: <select name="Estado" value={formData.Estado} onChange={handleChange} className="select-soft"><option value="A">Activo</option><option value="I">Inactivo</option><option value="R">Retirado</option><option value="S">Suspendido</option></select> },
  ];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
        <button onClick={() => navigate('/socios')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors"><ArrowLeft size={18} /></button>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary-500/10 dark:bg-primary-900/30"><User size={22} className="text-primary-600 dark:text-primary-400" /></div>
          <div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">{isEditing ? 'Editar Socio' : 'Nuevo Socio'}</h1>
            <p className="text-sm text-surface-500 dark:text-surface-400">{isEditing ? 'Actualice la información del socio' : 'Registre un nuevo socio en el sistema'}</p>
          </div>
        </div>
      </motion.div>

      {error && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-50/80 border border-red-200/60 text-red-600 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400 px-4 py-3 rounded-xl text-sm">{error}</motion.div>}

      <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} onSubmit={handleSubmit} className="glass-card p-6 lg:p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {fields.map((f, i) => (
            <div key={i}><label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">{f.label}</label>{f.content}</div>
          ))}
          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Dirección</label>
            <textarea name="Direccion" value={formData.Direccion} onChange={handleChange} rows="2" className="input-soft resize-none" placeholder="Dirección completa" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
          <button type="button" onClick={() => navigate('/socios')} className="btn-pill-secondary">Cancelar</button>
          <button type="submit" disabled={loading} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50">
            {loading ? <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" /> : <><Save size={18} />{isEditing ? 'Actualizar' : 'Registrar'}</>}
          </button>
        </div>
      </motion.form>

      <ConfirmationModal
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel="Cancelar"
        type={confirmState.type}
        loading={loading}
        onConfirm={() => { setConfirmState({ open: false, type: 'warning', title: '', message: '' }); doSave(); }}
        onCancel={() => setConfirmState({ open: false, type: 'warning', title: '', message: '' })}
      />
    </div>
  );
};

export default SocioFormPage;
