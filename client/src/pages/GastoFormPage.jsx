import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Save, ArrowLeft, CheckCircle } from 'lucide-react';
import gastosService from '../services/gastosService';
import { useAppToast } from '../context/ToastContext';

const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'YAPE', label: 'Yape' },
  { value: 'PLIN', label: 'Plin' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'DEPOSITO', label: 'Depósito' }
];

const GastoFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const toast = useAppToast();

  const now = new Date();
  const [formData, setFormData] = useState({
    Concepto: '',
    Descripcion: '',
    Monto: '',
    Metodo_pago: 'EFECTIVO',
    Numero_comprobante: '',
    numero_operacion: '',
    fecha_gasto: now.toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);

  useEffect(() => {
    if (isEditing) loadGasto();
  }, [isEditing, id]);

  const loadGasto = async () => {
    try {
      setLoadingData(true);
      const gasto = await gastosService.getById(id);
      setFormData({
        Concepto: gasto.Concepto || '',
        Descripcion: gasto.Descripcion || '',
        Monto: gasto.Monto || '',
        Metodo_pago: gasto.Metodo_pago || 'EFECTIVO',
        Numero_comprobante: gasto.Numero_comprobante || '',
        numero_operacion: gasto.numero_operacion || '',
        fecha_gasto: gasto.fecha_gasto ? gasto.fecha_gasto.split('T')[0] : now.toISOString().split('T')[0]
      });
    } catch (error) {
      setError('Error al cargar gasto');
      toast.error('Error al cargar datos del gasto.');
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
      const payload = {
        Concepto: formData.Concepto,
        Descripcion: formData.Descripcion || null,
        Monto: parseFloat(formData.Monto),
        Metodo_pago: formData.Metodo_pago,
        Numero_comprobante: formData.Numero_comprobante || null,
        numero_operacion: formData.numero_operacion || null,
        fecha_gasto: formData.fecha_gasto
      };

      if (isEditing) {
        await gastosService.update(id, payload);
        toast.success('Gasto actualizado correctamente.');
        navigate('/gastos');
      } else {
        await gastosService.create(payload);
        setCreated(true);
        toast.success('Gasto registrado correctamente.');
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.error || 'Error al guardar';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (created && !isEditing) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate('/gastos')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">Registrar Gasto</h1>
        </div>
        <div className="glass-card p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-surface-800 dark:text-surface-200 mb-2">Gasto Registrado Exitosamente</h2>
          <p className="text-surface-500 dark:text-surface-400 mb-6">
            El gasto <strong>{formData.Concepto}</strong> por <strong>S/ {Number(formData.Monto).toFixed(2)}</strong> ha sido registrado.
          </p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => { setCreated(false); setFormData({ Concepto: '', Descripcion: '', Monto: '', Metodo_pago: 'EFECTIVO', Numero_comprobante: '', numero_operacion: '', fecha_gasto: now.toISOString().split('T')[0] }); }}
              className="btn-pill-primary flex items-center gap-2"
            >
              Registrar otro gasto
            </button>
            <button onClick={() => navigate('/gastos')} className="btn-pill-secondary">
              Volver a la lista
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/gastos')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">
          {isEditing ? 'Editar Gasto' : 'Registrar Gasto'}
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
          Cargando datos del gasto...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-card p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Concepto *</label>
              <input type="text" name="Concepto" value={formData.Concepto} onChange={handleChange} className="input-soft w-full" placeholder="Ej: Compra de útiles de oficina" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Monto (S/.) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500 dark:text-surface-400 font-medium">S/.</span>
                <input type="number" name="Monto" value={formData.Monto} onChange={handleChange} step="0.01" min="0.01" className="input-soft w-full pl-12" placeholder="0.00" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Fecha del Gasto *</label>
              <input type="date" name="fecha_gasto" value={formData.fecha_gasto} onChange={handleChange} lang="es" className="input-soft w-full" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Método de Pago *</label>
              <select name="Metodo_pago" value={formData.Metodo_pago} onChange={handleChange} className="select-soft w-full" required>
                {METODOS_PAGO.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">N° Comprobante</label>
              <input type="text" name="Numero_comprobante" value={formData.Numero_comprobante} onChange={handleChange} className="input-soft w-full" placeholder="Ej: B001-001234" />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">N° Operación</label>
              <input type="text" name="numero_operacion" value={formData.numero_operacion} onChange={handleChange} className="input-soft w-full" placeholder="Opcional" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Descripción</label>
              <textarea name="Descripcion" value={formData.Descripcion} onChange={handleChange} rows="3" className="input-soft w-full resize-none" placeholder="Descripción detallada del gasto..." />
            </div>
          </div>
          <div className="flex justify-end gap-4 mt-6 pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
            <button type="button" onClick={() => navigate('/gastos')} className="btn-pill-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50">
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <Save size={18} />
                  {isEditing ? 'Actualizar' : 'Registrar'}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </motion.div>
  );
};

export default GastoFormPage;
