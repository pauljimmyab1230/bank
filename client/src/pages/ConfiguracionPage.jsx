import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, Building2, FileText, Phone, Mail, Globe, Percent, Banknote } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import configuracionService from '../services/configuracionService';
import { useAppToast } from '../context/ToastContext';

const ConfiguracionPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.Rol === 'ADMINISTRADOR';
  const toast = useAppToast();

  const [formData, setFormData] = useState({
    Nombre_banquito: '', RUC: '', Direccion: '', Telefono: '', Correo: '',
    Logo: '', Moneda: 'S/.', Tasa_interes_default: '', Aporte_minimo: '', Porcentaje_reserva: '10'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadConfig(); }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const data = await configuracionService.getAll();
      if (data) {
        setFormData({
          Nombre_banquito: data.Nombre_banquito || data.nombre_banquito || '',
          RUC: data.RUC || '',
          Direccion: data.Direccion || '',
          Telefono: data.Telefono || '',
          Correo: data.Correo || '',
          Logo: data.Logo || '',
          Moneda: data.Moneda || 'S/.',
          Tasa_interes_default: data.Tasa_interes_default || '',
          Aporte_minimo: data.Aporte_minimo || '',
          Porcentaje_reserva: data.Porcentaje_reserva || '10'
        });
      }
    } catch (error) {
      toast.error('Error al cargar configuración.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await configuracionService.update(formData);
      toast.success('Configuración guardada correctamente.');
    } catch (error) {
      toast.error('Error al guardar configuración.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">Configuración del Sistema</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Datos generales de la entidad</p>
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-amber-50/80 border border-amber-200/60 text-amber-700 px-4 py-3 rounded-xl mb-6">
          Solo el rol ADMINISTRADOR puede modificar la configuración.
        </div>
      )}

      <div className="glass-card p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Building2 size={16} className="inline mr-1" />Nombre del Banco / Entidad *
            </label>
            <input type="text" name="Nombre_banquito" value={formData.Nombre_banquito} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <FileText size={16} className="inline mr-1" />RUC
            </label>
            <input type="text" name="RUC" value={formData.RUC} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" inputMode="numeric" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Building2 size={16} className="inline mr-1" />Dirección
            </label>
            <input type="text" name="Direccion" value={formData.Direccion} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Phone size={16} className="inline mr-1" />Teléfono
            </label>
            <input type="text" name="Telefono" value={formData.Telefono} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" inputMode="numeric" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Mail size={16} className="inline mr-1" />Correo
            </label>
            <input type="email" name="Correo" value={formData.Correo} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Globe size={16} className="inline mr-1" />URL del Logo
            </label>
            <input type="url" name="Logo" value={formData.Logo} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>

          <div className="border-t border-surface-100/60 dark:border-surface-700/50 pt-6 md:col-span-2">
            <h3 className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-4">Parámetros Financieros</h3>
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Banknote size={16} className="inline mr-1" />Moneda
            </label>
            <input type="text" name="Moneda" value={formData.Moneda} onChange={handleChange} disabled={!isAdmin} className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Percent size={16} className="inline mr-1" />Tasa de Interés Default (%)
            </label>
            <input type="number" name="Tasa_interes_default" value={formData.Tasa_interes_default} onChange={handleChange} disabled={!isAdmin} step="0.01" min="0" className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Banknote size={16} className="inline mr-1" />Aporte Mínimo (S/.)
            </label>
            <input type="number" name="Aporte_minimo" value={formData.Aporte_minimo} onChange={handleChange} disabled={!isAdmin} step="0.01" min="0" className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              <Percent size={16} className="inline mr-1" />Porcentaje de Reserva (%)
            </label>
            <input type="number" name="Porcentaje_reserva" value={formData.Porcentaje_reserva} onChange={handleChange} disabled={!isAdmin} step="0.01" min="0" max="100" className="input-soft w-full px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed" />
          </div>
        </div>

        {isAdmin && (
          <div className="flex justify-end pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
            <button onClick={handleSave} disabled={saving} className="btn-pill-primary flex items-center gap-2 px-6 py-2 disabled:opacity-50">
              {saving ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <><Save size={20} />Guardar Configuración</>
              )}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ConfiguracionPage;
