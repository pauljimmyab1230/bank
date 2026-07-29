import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Save, ArrowLeft, Users, Check, X, Clock, AlertCircle } from 'lucide-react';
import asistenciaService from '../services/asistenciaService';
import reunionesService from '../services/reunionesService';
import sociosService from '../services/sociosService';
import { useAppToast } from '../context/ToastContext';

const ESTADOS = {
  A: { label: 'Asistió', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: Check },
  F: { label: 'Faltó', color: 'bg-red-100 text-red-800 border-red-300', icon: X },
  J: { label: 'Justificado', color: 'bg-amber-100 text-amber-800 border-amber-300', icon: AlertCircle },
  T: { label: 'Tardanza', color: 'bg-orange-100 text-orange-800 border-orange-300', icon: Clock }
};

const AsistenciaPage = () => {
  const { reunionId } = useParams();
  const navigate = useNavigate();
  const toast = useAppToast();
  const [reunion, setReunion] = useState(null);
  const [socios, setSocios] = useState([]);
  const [asistencias, setAsistencias] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadData();
  }, [reunionId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reunionData, sociosData] = await Promise.all([
        reunionesService.getById(reunionId),
        sociosService.getAll({ limit: 1000, estado: 'activo' })
      ]);
      setReunion(reunionData);
      const listaSocios = sociosData.socios || sociosData || [];

      let asistenciasExistentes = {};
      try {
        const asistenciasData = await asistenciaService.getAll(reunionId);
        const lista = asistenciasData.asistencias || asistenciasData || [];
        lista.forEach(a => {
          asistenciasExistentes[a.Socio_idSocio || a.socioId] = a;
        });
      } catch (e) {}

      const initialAsistencias = {};
      listaSocios.forEach(s => {
        const id = s.idSocio || s.id;
        const existente = asistenciasExistentes[id];
        initialAsistencias[id] = {
          ...existente,
          idSocio: id,
          Socio: s,
          Estado: existente?.Estado || 'A',
          observacion: existente?.observacion || ''
        };
      });

      setSocios(listaSocios);
      setAsistencias(initialAsistencias);
      calculateStats(initialAsistencias);
    } catch (error) {
      toast.error('Error al cargar datos de asistencia.');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    const values = Object.values(data);
    setStats({
      presentes: values.filter(a => a.Estado === 'A').length,
      faltas: values.filter(a => a.Estado === 'F').length,
      justificados: values.filter(a => a.Estado === 'J').length,
      tardanzas: values.filter(a => a.Estado === 'T').length,
      total: values.length
    });
  };

  const handleEstadoChange = (socioId, estado) => {
    const updated = { ...asistencias, [socioId]: { ...asistencias[socioId], Estado: estado } };
    setAsistencias(updated);
    calculateStats(updated);
  };

  const handleObservacionChange = (socioId, observacion) => {
    setAsistencias({ ...asistencias, [socioId]: { ...asistencias[socioId], observacion } });
  };

  const markAll = (estado) => {
    const updated = {};
    Object.keys(asistencias).forEach(id => {
      updated[id] = { ...asistencias[id], Estado: estado };
    });
    setAsistencias(updated);
    calculateStats(updated);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = Object.values(asistencias).map(a => ({
        Socio_idSocio: a.idSocio,
        Estado: a.Estado,
        observacion: a.observacion,
        Reunion_idReunion: parseInt(reunionId)
      }));
      await asistenciaService.bulkCreate(reunionId, payload);
      toast.success('Asistencia guardada correctamente.');
    } catch (error) {
      toast.error('Error al guardar asistencia.');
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
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/reuniones')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">Registro de Asistencia</h1>
          {reunion && (
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
              {reunion.titulo} - {reunion.Fecha ? new Date(reunion.Fecha).toLocaleDateString('es-PE') : ''}
            </p>
          )}
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[
            { label: 'Total Socios', value: stats.total, color: 'text-surface-800 dark:text-surface-200' },
            { label: 'Presentes', value: stats.presentes, color: 'text-emerald-600' },
            { label: 'Faltas', value: stats.faltas, color: 'text-red-600' },
            { label: 'Justificados', value: stats.justificados, color: 'text-amber-600' },
            { label: 'Tardanzas', value: stats.tardanzas, color: 'text-orange-600' },
          ].map((s) => (
            <div key={s.label} className="glass-card p-5">
              <p className="text-xs text-surface-500 dark:text-surface-400">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="glass-card mb-6 overflow-hidden">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-surface-700 dark:text-surface-300">Marcar todos como:</span>
          {Object.entries(ESTADOS).map(([key, val]) => {
            const Icon = val.icon;
            return (
              <button key={key} onClick={() => markAll(key)} className="btn-pill-secondary text-xs flex items-center gap-1.5">
                <Icon size={14} />{val.label}
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-surface-100/60">
          {socios.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="p-4 rounded-full bg-surface-100 dark:bg-surface-700/50 mx-auto w-fit mb-3">
                <Users size={24} className="text-surface-400 dark:text-surface-500" />
              </div>
              <p className="text-surface-500 dark:text-surface-400 font-medium">No hay socios activos registrados</p>
            </div>
          ) : (
            socios.map((socio) => {
              const id = socio.idSocio || socio.id;
              const asistencia = asistencias[id] || { Estado: 'A', observacion: '' };
              const estadoInfo = ESTADOS[asistencia.Estado] || ESTADOS.A;

              return (
                <div key={id} className="p-4 hover:bg-surface-50/50 flex flex-col md:flex-row md:items-center gap-3 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-900 dark:text-surface-100">
                      {socio.Nombres} {socio.Apellido_paterno} {socio.Apellido_materno}
                    </p>
                    <p className="text-xs text-surface-500 dark:text-surface-400">{socio.numero_socio || socio.numero_miembro || ''}</p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {Object.entries(ESTADOS).map(([key, val]) => (
                      <button
                        key={key}
                        onClick={() => handleEstadoChange(id, key)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                          asistencia.Estado === key
                            ? val.color
                            : 'border-surface-200 dark:border-surface-700 text-surface-500 dark:text-surface-400 hover:bg-surface-50 dark:hover:bg-surface-700/30'
                        }`}
                      >
                        {val.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Observación"
                    value={asistencia.observacion || ''}
                    onChange={(e) => handleObservacionChange(id, e.target.value)}
                    className="input-soft w-full md:w-48 text-sm"
                  />
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving || socios.length === 0} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50">
          {saving ? (
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
          ) : (
            <>
              <Save size={20} />
              Guardar Asistencia
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
};

export default AsistenciaPage;
