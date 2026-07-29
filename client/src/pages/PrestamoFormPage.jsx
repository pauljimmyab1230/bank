import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Save, ArrowLeft, Search, Calculator, CheckCircle } from 'lucide-react';
import prestamosService from '../services/prestamosService';
import sociosService from '../services/sociosService';
import { useAppToast } from '../context/ToastContext';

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

const PrestamoFormPage = () => {
  const navigate = useNavigate();
  const toast = useAppToast();
  const [formData, setFormData] = useState({
    socio_id: '',
    Monto: '',
    tasa_interes: '',
    numero_cuotas: '',
    motivo: ''
  });
  const [socios, setSocios] = useState([]);
  const [searchSocio, setSearchSocio] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [showSocioDropdown, setShowSocioDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdPrestamo, setCreatedPrestamo] = useState(null);
  const debounceRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    loadSocios();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowSocioDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadSocios = async () => {
    try {
      const data = await sociosService.getAll({ limit: 200, estado: 'A' });
      setSocios(data.socios || data);
    } catch (error) {}
  };

  const handleSearchSocio = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    setShowSocioDropdown(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setSearchSocio(value); }, 200);
  };

  const selectSocio = (socio) => {
    setFormData({ ...formData, socio_id: socio.idSocio || socio.id });
    setSearchInput(`${socio.Nombres} ${socio.Apellido_paterno} ${socio.Apellido_materno}`);
    setShowSocioDropdown(false);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const simulador = useMemo(() => {
    const monto = parseFloat(formData.Monto);
    const tasa = parseFloat(formData.tasa_interes);
    const cuotas = parseInt(formData.numero_cuotas);

    if (!monto || !tasa || !cuotas || monto <= 0 || tasa <= 0 || cuotas <= 0) return null;

    const tasaMensual = tasa / 100 / 12;
    const capitalCuota = monto / cuotas;

    const cronograma = [];
    let saldo = monto;
    let totalIntereses = 0;

    for (let i = 1; i <= cuotas; i++) {
      const interesMes = saldo * tasaMensual;
      const cuotaMes = capitalCuota + interesMes;
      saldo -= capitalCuota;
      totalIntereses += interesMes;
      cronograma.push({
        numero: i,
        capital: capitalCuota.toFixed(2),
        interes: interesMes.toFixed(2),
        cuota: cuotaMes.toFixed(2),
        saldo: Math.max(0, saldo).toFixed(2)
      });
    }

    const totalPagar = monto + totalIntereses;
    const cuotaMensual = capitalCuota + (monto * tasaMensual);

    return {
      cuotaMensual: cuotaMensual.toFixed(2),
      totalPagar: totalPagar.toFixed(2),
      totalIntereses: totalIntereses.toFixed(2),
      cronograma
    };
  }, [formData.Monto, formData.tasa_interes, formData.numero_cuotas]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await prestamosService.create({
        Socio_idSocio: formData.socio_id,
        Monto: parseFloat(formData.Monto),
        tasa_interes: parseFloat(formData.tasa_interes),
        numero_cuotas: parseInt(formData.numero_cuotas),
        motivo: formData.motivo || null,
        fecha_solicitud: new Date().toISOString().split('T')[0]
      });
      const socio = socios.find(s => String(s.idSocio || s.id) === String(formData.socio_id));
      toast.success('Solicitud de préstamo creada exitosamente.');
      setCreatedPrestamo({
        id: result.id,
        Numero: result.Numero || 'Pendiente',
        socioNombre: socio ? `${socio.Nombres} ${socio.Apellido_paterno} ${socio.Apellido_materno}` : '',
        Monto: parseFloat(formData.Monto),
        cuotas: parseInt(formData.numero_cuotas),
        tasa: parseFloat(formData.tasa_interes)
      });
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.detail || 'Error al crear solicitud';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const filteredSocios = socios.filter(s =>
    `${s.Nombres || ''} ${s.Apellido_paterno || ''} ${s.Apellido_materno || ''} ${s.Dni || ''}`.toLowerCase().includes(searchSocio.toLowerCase())
  );

  const selectedSocio = socios.find(s => String(s.idSocio || s.id) === String(formData.socio_id));

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/prestamos')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">Solicitar Préstamo</h1>
      </div>

      {error && (
        <div className="bg-red-50/80 border border-red-200/60 text-red-600 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400 px-4 py-3 rounded-xl mb-6">
          {error}
        </div>
      )}

      {createdPrestamo && (
        <div className="glass-card p-8 text-center mb-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-surface-800 dark:text-surface-200 mb-2">Solicitud Enviada Exitosamente</h2>
          <p className="text-surface-500 dark:text-surface-400 mb-6">
            La solicitud de préstamo para <strong>{createdPrestamo.socioNombre}</strong> ha sido registrada.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <button onClick={() => navigate('/prestamos')} className="btn-pill-primary">Ver Préstamos</button>
            <button onClick={() => { setCreatedPrestamo(null); setError(''); setFormData({ socio_id: '', Monto: '', tasa_interes: '', numero_cuotas: '', motivo: '' }); setSearchInput(''); setSearchSocio(''); }} className="btn-pill-secondary">Nueva Solicitud</button>
          </div>
        </div>
      )}

      {!createdPrestamo && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="glass-card p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2" ref={dropdownRef}>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Socio *</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500 pointer-events-none" size={16} />
                  <input
                    type="text"
                    placeholder="Buscar socio por nombre o DNI..."
                    value={searchInput}
                    onChange={handleSearchSocio}
                    onFocus={() => setShowSocioDropdown(true)}
                    className="w-full input-pill pl-9 pr-4 py-2"
                  />
                  {showSocioDropdown && filteredSocios.length > 0 && (
                    <div className="absolute z-20 w-full mt-1 bg-white rounded-xl border border-surface-200/60 dark:border-surface-700 shadow-lg max-h-60 overflow-y-auto">
                      {filteredSocios.slice(0, 20).map(s => (
                        <button
                          key={s.idSocio || s.id}
                          type="button"
                          onClick={() => selectSocio(s)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-surface-50 dark:hover:bg-surface-700/30 transition-colors text-left ${
                            String(s.idSocio || s.id) === String(formData.socio_id) ? 'bg-primary-50/60' : ''
                          }`}
                        >
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(s.idSocio || s.id)}`}>
                            {getInitials(s.Nombres, s.Apellido_paterno)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-surface-800 dark:text-surface-200 truncate">
                              {s.Nombres} {s.Apellido_paterno} {s.Apellido_materno}
                            </div>
                            <div className="text-xs text-surface-400 dark:text-surface-500">DNI: {s.Dni || '-'}</div>
                          </div>
                          {String(s.idSocio || s.id) === String(formData.socio_id) && (
                            <CheckCircle size={16} className="text-primary-500 shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {selectedSocio && (
                  <div className="mt-2 flex items-center gap-3 bg-primary-50/40 rounded-xl px-4 py-2">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(selectedSocio.idSocio || selectedSocio.id)}`}>
                      {getInitials(selectedSocio.Nombres, selectedSocio.Apellido_paterno)}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-surface-800 dark:text-surface-200">{selectedSocio.Nombres} {selectedSocio.Apellido_paterno} {selectedSocio.Apellido_materno}</div>
                      <div className="text-xs text-surface-400 dark:text-surface-500">DNI: {selectedSocio.Dni || '-'} | Código: {selectedSocio.Codigo || '-'}</div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Monto Solicitado (S/.) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500 dark:text-surface-400 font-medium">S/.</span>
                  <input
                    type="number"
                    name="Monto"
                    value={formData.Monto}
                    onChange={handleChange}
                    step="0.01"
                    min="1"
                    className="w-full input-soft pl-12 pr-4 py-2"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Tasa de Interés Mensual (%) *</label>
                <div className="relative">
                  <input
                    type="number"
                    name="tasa_interes"
                    value={formData.tasa_interes}
                    onChange={handleChange}
                    step="0.01"
                    min="0.1"
                    max="20"
                    className="w-full input-soft pl-4 pr-8 py-2"
                    placeholder="2.5"
                    required
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500">%</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Número de Cuotas *</label>
                <input
                  type="number"
                  name="numero_cuotas"
                  value={formData.numero_cuotas}
                  onChange={handleChange}
                  min="1"
                  max="60"
                  className="w-full input-soft px-4 py-2"
                  placeholder="12"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Motivo del Préstamo</label>
                <textarea
                  name="motivo"
                  value={formData.motivo}
                  onChange={handleChange}
                  rows="3"
                  className="w-full input-soft px-4 py-2"
                  placeholder="Describe el motivo del préstamo..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-6 pt-6 border-t border-surface-100/60 dark:border-surface-700/50">
              <button
                type="button"
                onClick={() => navigate('/prestamos')}
                className="btn-pill-secondary px-6 py-2"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading || !formData.socio_id}
                className="btn-pill-primary px-6 py-2 flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary-500 border-t-transparent"></div>
                ) : (
                  <>
                    <Save size={20} />
                    Enviar Solicitud
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-1">
          <div className="glass-card p-6 sticky top-6">
            <div className="flex items-center gap-2 mb-4">
              <Calculator className="text-primary-600 dark:text-primary-400" size={24} />
              <h3 className="text-lg font-semibold text-surface-800 dark:text-surface-200">Simulador de Cuotas</h3>
            </div>

            {simulador ? (
              <div className="space-y-4">
                <div className="bg-primary-50/60 rounded-2xl p-4">
                  <p className="text-sm text-surface-600 dark:text-surface-400">Cuota Mensual</p>
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">S/ {simulador.cuotaMensual}</p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between bg-surface-50/60 rounded-xl px-3 py-1.5">
                    <span className="text-surface-500 dark:text-surface-400">Monto solicitado:</span>
                    <span className="font-medium">S/ {Number(formData.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between bg-surface-50/60 rounded-xl px-3 py-1.5">
                    <span className="text-surface-500 dark:text-surface-400">Total a Pagar:</span>
                    <span className="font-medium">S/ {simulador.totalPagar}</span>
                  </div>
                  <div className="flex justify-between bg-surface-50/60 rounded-xl px-3 py-1.5">
                    <span className="text-surface-500 dark:text-surface-400">Total Intereses:</span>
                    <span className="font-medium text-red-600">S/ {simulador.totalIntereses}</span>
                  </div>
                  <div className="flex justify-between bg-surface-50/60 rounded-xl px-3 py-1.5">
                    <span className="text-surface-500 dark:text-surface-400">N° Cuotas:</span>
                    <span className="font-medium">{formData.numero_cuotas}</span>
                  </div>
                </div>

                <div className="border-t border-surface-200/50 pt-3">
                  <p className="text-xs font-medium text-surface-500 dark:text-surface-400 uppercase mb-2">Primeras cuotas</p>
                  <div className="space-y-1">
                    {simulador.cronograma.slice(0, 3).map(c => (
                      <div key={c.numero} className="flex justify-between text-xs bg-surface-50/60 rounded-xl px-3 py-1.5">
                        <span className="text-surface-600 dark:text-surface-400">Cuota {c.numero}</span>
                        <span className="font-medium">S/ {c.cuota}</span>
                      </div>
                    ))}
                    {simulador.cronograma.length > 3 && (
                      <p className="text-xs text-surface-400 dark:text-surface-500 text-center">... y {simulador.cronograma.length - 3} cuotas más</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-surface-500 dark:text-surface-400">
                <Calculator size={32} className="mx-auto mb-2 text-surface-300" />
                <p className="text-sm">Ingresa monto, tasa y cuotas para ver el cálculo</p>
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </motion.div>
  );
};

export default PrestamoFormPage;
