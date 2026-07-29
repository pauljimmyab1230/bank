import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, Search, Download, CheckCircle, ChevronDown, AlertCircle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import aportesService from '../services/aportesService';
import sociosService from '../services/sociosService';
import reportesPdfService from '../services/reportesPdfService';
import { useAppToast } from '../context/ToastContext';

const MESES = [
  { value: '01', label: 'Enero' }, { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' }, { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' }, { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' }, { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' }, { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' }
];

const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'YAPE', label: 'Yape' },
  { value: 'PLIN', label: 'Plin' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'DEPOSITO', label: 'Depósito' }
];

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

const AporteFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const toast = useAppToast();
  const dropdownRef = useRef(null);

  const now = new Date();
  const [formData, setFormData] = useState({
    socio_id: '',
    Monto: '',
    mes: String(now.getMonth() + 1).padStart(2, '0'),
    anio: String(now.getFullYear()),
    Fecha_pago: now.toISOString().split('T')[0],
    Metodo_pago: 'EFECTIVO',
    Numero_comprobante: '',
    Observacion: ''
  });
  const [socios, setSocios] = useState([]);
  const [searchSocio, setSearchSocio] = useState('');
  const [searchSocioDebounced, setSearchSocioDebounced] = useState('');
  const debounceSocioRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);
  const [error, setError] = useState('');
  const [createdAporte, setCreatedAporte] = useState(null);
  const [downloadingComprobante, setDownloadingComprobante] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [aportesExistentes, setAportesExistentes] = useState(null);

  useEffect(() => {
    loadSocios();
    if (isEditing) loadAporte();
  }, [id, isEditing]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (formData.socio_id && !isEditing) {
      const periodo = `${formData.anio}-${formData.mes}`;
      aportesService.checkExistente(formData.socio_id, periodo)
        .then(data => setAportesExistentes(data))
        .catch(() => setAportesExistentes(null));
    } else {
      setAportesExistentes(null);
    }
  }, [formData.socio_id, formData.mes, formData.anio, isEditing]);

  const loadSocios = async () => {
    try {
      const data = await sociosService.getAll({ limit: 200 });
      setSocios(data.socios || data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const loadAporte = async () => {
    try {
      setLoadingData(true);
      const aporte = await aportesService.getById(id);
      let mes = String(now.getMonth() + 1).padStart(2, '0');
      let anio = String(now.getFullYear());
      if (aporte.periodo) {
        const parts = aporte.periodo.split('-');
        anio = parts[0];
        mes = parts[1];
      }
      setFormData({
        socio_id: aporte.Socio_idSocio || '',
        Monto: aporte.Monto || '',
        mes,
        anio,
        Fecha_pago: aporte.Fecha_pago ? aporte.Fecha_pago.split('T')[0] : '',
        Metodo_pago: aporte.Metodo_pago || 'EFECTIVO',
        Numero_comprobante: aporte.Numero_comprobante || '',
        Observacion: aporte.Observacion || ''
      });
    } catch (error) {
      setError('Error al cargar aporte');
      toast.error('Error al cargar datos del aporte.');
    } finally {
      setLoadingData(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSearchSocio = (e) => {
    const value = e.target.value;
    setSearchSocio(value);
    if (debounceSocioRef.current) clearTimeout(debounceSocioRef.current);
    debounceSocioRef.current = setTimeout(() => setSearchSocioDebounced(value), 300);
  };

  const handleSelectSocio = (socio) => {
    setFormData({ ...formData, socio_id: socio.idSocio });
    setSearchSocio('');
    setSearchSocioDebounced('');
    setDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        Socio_idSocio: formData.socio_id,
        Monto: parseFloat(formData.Monto),
        periodo: `${formData.anio}-${formData.mes}`,
        Fecha_pago: formData.Fecha_pago,
        Metodo_pago: formData.Metodo_pago,
        Numero_comprobante: formData.Numero_comprobante || null,
        Observacion: formData.Observacion || null
      };

      if (isEditing) {
        await aportesService.update(id, payload);
        toast.success('Aporte actualizado correctamente.');
        navigate('/aportes');
      } else {
        const result = await aportesService.create(payload);
        setCreatedAporte(result.aporte || result);
        toast.success('Aporte registrado exitosamente.');
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.error || 'Error al guardar';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const filteredSocios = socios.filter(s =>
    `${s.Nombres || ''} ${s.Apellido_paterno || ''} ${s.Apellido_materno || ''} ${s.Dni || ''}`.toLowerCase().includes(searchSocioDebounced.toLowerCase())
  );

  const selectedSocio = socios.find(s => s.idSocio === Number(formData.socio_id));

  const handleDownloadComprobante = async () => {
    if (!createdAporte) return;
    try {
      setDownloadingComprobante(true);
      await reportesPdfService.downloadComprobanteAporte(createdAporte.idAporte);
      toast.success('Comprobante descargado.');
    } catch (error) {
      toast.error('Error al descargar comprobante.');
    } finally {
      setDownloadingComprobante(false);
    }
  };

  const currentYear = now.getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/aportes')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary-500/10 dark:bg-primary-900/30">
            <Save size={22} className="text-primary-500" />
          </div>
          <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">
            {isEditing ? 'Editar Aporte' : 'Registrar Aporte'}
          </h1>
        </div>
      </div>

      {error && (
        <div className="bg-red-50/80 border border-red-200/60 text-red-600 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400 px-4 py-3 rounded-xl mb-6">
          {error}
        </div>
      )}

      {createdAporte && (
        <div className="glass-card p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-surface-800 dark:text-surface-200 mb-2">Aporte Registrado Exitosamente</h2>
          <p className="text-surface-500 dark:text-surface-400 mb-6">
            El aporte de <strong>{createdAporte.socio_nombres} {createdAporte.socio_apellido_paterno}</strong> ha sido registrado.
          </p>

          <div className="bg-surface-50 rounded-xl p-4 mb-6 text-left max-w-md mx-auto">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-surface-500 dark:text-surface-400">Socio:</span></div>
              <div className="font-medium">{createdAporte.socio_nombres} {createdAporte.socio_apellido_paterno} {createdAporte.socio_apellido_materno}</div>
              <div><span className="text-surface-500 dark:text-surface-400">Monto:</span></div>
              <div className="font-medium text-green-600">S/ {Number(createdAporte.Monto).toFixed(2)}</div>
              <div><span className="text-surface-500 dark:text-surface-400">Período:</span></div>
              <div className="font-medium">{createdAporte.periodo}</div>
            </div>
          </div>

          <div className="flex justify-center gap-4 flex-wrap">
            <button
              onClick={handleDownloadComprobante}
              disabled={downloadingComprobante}
              className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 font-medium transition-colors"
            >
              <Download size={20} />
              {downloadingComprobante ? 'Generando...' : 'Descargar Comprobante PDF'}
            </button>
            <button
              onClick={() => setCreatedAporte(null)}
              className="btn-pill-primary flex items-center gap-2"
            >
              Registrar otro aporte
            </button>
            <button
              onClick={() => navigate('/aportes')}
              className="btn-pill-secondary"
            >
              Volver a la lista
            </button>
          </div>
        </div>
      )}

      {!createdAporte && loadingData && (
        <div className="glass-card p-6 text-center text-surface-500 dark:text-surface-400">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary-500 border-t-transparent mx-auto mb-2"></div>
          Cargando datos del aporte...
        </div>
      )}

      {!createdAporte && !loadingData && (
        <form onSubmit={handleSubmit} className="glass-card p-6">
          {aportesExistentes && aportesExistentes.count > 0 && !isEditing && (
            <div className="flex items-start gap-3 bg-blue-50/80 border border-blue-200/60 text-blue-700 px-4 py-3 rounded-xl mb-6">
              <Info size={18} className="mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <span className="font-medium">Este socio ya tiene {aportesExistentes.count} aporte{aportesExistentes.count > 1 ? 's' : ''} en este período.</span>{' '}
                Puede registrar otro aporte si es necesario.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Socio *</label>
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="input-soft w-full flex items-center justify-between text-left min-h-[44px]"
                >
                  {selectedSocio ? (
                    <div className="flex items-center gap-3">
                      <div className={`h-8 w-8 rounded-full ${getAvatarColor(selectedSocio.idSocio)} flex items-center justify-center flex-shrink-0`}>
                        <span className="text-white text-xs font-bold">{getInitials(selectedSocio.Nombres, selectedSocio.Apellido_paterno)}</span>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-surface-800 dark:text-surface-200">{selectedSocio.Nombres} {selectedSocio.Apellido_paterno} {selectedSocio.Apellido_materno}</span>
                        <span className="text-xs text-surface-500 dark:text-surface-400 block">{selectedSocio.Dni}</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-surface-400 dark:text-surface-500">Seleccionar socio</span>
                  )}
                  <ChevronDown size={18} className={`text-surface-400 dark:text-surface-500 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute z-50 w-full mt-1 bg-white rounded-xl shadow-lg border border-surface-100 max-h-64 overflow-hidden"
                    >
                      <div className="p-2 border-b border-surface-100/60 dark:border-surface-700/50">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500 pointer-events-none" size={16} />
                          <input
                            type="text"
                            placeholder="Buscar por nombre o DNI..."
                            value={searchSocio}
                            onChange={handleSearchSocio}
                            className="input-pill w-full pl-9 text-sm py-2"
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="overflow-y-auto max-h-48">
                        {filteredSocios.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-surface-500 dark:text-surface-400 text-center">No se encontraron socios</div>
                        ) : (
                          filteredSocios.map(s => (
                            <button
                              key={s.idSocio}
                              type="button"
                              onClick={() => handleSelectSocio(s)}
                              className={`w-full px-3 py-2.5 flex items-center gap-3 hover:bg-surface-50 dark:hover:bg-surface-700/30 text-left transition-colors ${
                                s.idSocio === Number(formData.socio_id) ? 'bg-primary-50' : ''
                              }`}
                            >
                              <div className={`h-8 w-8 rounded-full ${getAvatarColor(s.idSocio)} flex items-center justify-center flex-shrink-0`}>
                                <span className="text-white text-xs font-bold">{getInitials(s.Nombres, s.Apellido_paterno)}</span>
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-surface-800 dark:text-surface-200 truncate">{s.Nombres} {s.Apellido_paterno} {s.Apellido_materno}</div>
                                <div className="text-xs text-surface-500 dark:text-surface-400">{s.Dni}{s.Codigo ? ` · ${s.Codigo}` : ''}</div>
                              </div>
                              {s.Estado !== 'A' && (
                                <span className="ml-auto text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full flex-shrink-0">Inactivo</span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Monto (S/.) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500 dark:text-surface-400 font-medium">S/.</span>
                <input
                  type="number"
                  name="Monto"
                  value={formData.Monto}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className="input-soft w-full pl-12"
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Período (Mes y Año) *</label>
              <div className="flex gap-2">
                <select
                  name="mes"
                  value={formData.mes}
                  onChange={handleChange}
                  className="select-soft flex-1"
                  required
                >
                  {MESES.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                <select
                  name="anio"
                  value={formData.anio}
                  onChange={handleChange}
                  className="select-soft w-28"
                  required
                >
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Fecha de Pago *</label>
              <input
                type="date"
                name="Fecha_pago"
                value={formData.Fecha_pago}
                onChange={handleChange}
                lang="es"
                className="input-soft w-full"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Método de Pago *</label>
              <select
                name="Metodo_pago"
                value={formData.Metodo_pago}
                onChange={handleChange}
                className="select-soft w-full"
                required
              >
                {METODOS_PAGO.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">N° Comprobante</label>
              <input
                type="text"
                name="Numero_comprobante"
                value={formData.Numero_comprobante}
                onChange={handleChange}
                className="input-soft w-full"
                placeholder="Ej: COMP-001234"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Observaciones</label>
              <textarea
                name="Observacion"
                value={formData.Observacion}
                onChange={handleChange}
                rows="3"
                className="input-soft w-full min-h-[80px]"
                placeholder="Observaciones adicionales..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-4 mt-6 pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
            <button
              type="button"
              onClick={() => navigate('/aportes')}
              className="btn-pill-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-pill-primary flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <Save size={20} />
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

export default AporteFormPage;
