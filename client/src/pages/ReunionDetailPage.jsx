import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Edit2, CheckCircle, Calendar, MapPin, Clock, FileText } from 'lucide-react';
import reunionesService from '../services/reunionesService';
import asistenciaService from '../services/asistenciaService';

const ESTADO_STYLES = {
  PROGRAMADA: 'badge-info',
  REALIZADA: 'badge-success',
  CANCELADA: 'badge-danger'
};

const ReunionDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [reunion, setReunion] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reunionData, statsData] = await Promise.all([
        reunionesService.getById(id),
        asistenciaService.getEstadisticas(id).catch(() => null)
      ]);
      setReunion(reunionData);
      setStats(statsData);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatFecha = (fecha) => {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const formatHora = (hora) => {
    if (!hora) return '-';
    if (typeof hora === 'string' && hora.includes('T')) {
      return new Date(hora).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    }
    const parts = String(hora).split(':');
    return `${parts[0]}:${parts[1] || '00'}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!reunion) {
    return (
      <div className="text-center py-12">
        <div className="p-4 rounded-full bg-surface-100 mx-auto w-fit mb-4">
          <Calendar size={32} className="text-surface-400" />
        </div>
        <p className="text-surface-500 font-medium">Reunión no encontrada</p>
        <button onClick={() => navigate('/reuniones')} className="mt-4 btn-pill-secondary text-sm">
          Volver a reuniones
        </button>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/reuniones')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-surface-800">{reunion.titulo || 'Sin título'}</h1>
          <p className="text-sm text-surface-500">{reunion.Numero}</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/reuniones/${id}/editar`} className="btn-pill-secondary flex items-center gap-2 text-sm">
            <Edit2 size={16} /> Editar
          </Link>
          <Link to={`/reuniones/${id}/asistencia`} className="btn-pill-primary flex items-center gap-2 text-sm">
            <CheckCircle size={16} /> Asistencia
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-surface-800 mb-4">Información General</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Calendar size={18} className="text-surface-400" />
              <div>
                <p className="text-xs text-surface-500">Fecha</p>
                <p className="text-sm font-medium text-surface-800">{formatFecha(reunion.Fecha)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock size={18} className="text-surface-400" />
              <div>
                <p className="text-xs text-surface-500">Horario</p>
                <p className="text-sm font-medium text-surface-800">
                  {formatHora(reunion.hora_inicio)} - {formatHora(reunion.hora_fin)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin size={18} className="text-surface-400" />
              <div>
                <p className="text-xs text-surface-500">Lugar</p>
                <p className="text-sm font-medium text-surface-800">{reunion.Lugar || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <FileText size={18} className="text-surface-400" />
              <div>
                <p className="text-xs text-surface-500">Tipo / Estado</p>
                <div className="flex gap-2 mt-1">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${reunion.Tipo === 'EXTRAORDINARIA' ? 'badge-warning' : 'badge-neutral'}`}>
                    {reunion.Tipo}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${ESTADO_STYLES[reunion.Estado] || ''}`}>
                    {reunion.Estado}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {stats && (
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-surface-800 mb-4">Asistencia</h2>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Asistieron', value: stats.A || 0, color: 'emerald' },
                { label: 'Faltas', value: stats.F || 0, color: 'red' },
                { label: 'Justificados', value: stats.J || 0, color: 'amber' },
                { label: 'Tardanzas', value: stats.T || 0, color: 'orange' },
              ].map((item) => (
                <div key={item.label} className={`text-center p-3 bg-${item.color}-50/80 border border-${item.color}-200/60 rounded-xl`}>
                  <p className={`text-2xl font-bold text-${item.color}-600`}>{item.value}</p>
                  <p className="text-xs text-surface-500">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {(reunion.Agendas || reunion.Descripcion) && (
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-surface-800 mb-4">Detalles</h2>
          {reunion.Agendas && (
            <div className="mb-4">
              <p className="text-xs font-medium text-surface-500 mb-1">Agenda</p>
              <p className="text-sm text-surface-700 whitespace-pre-wrap">{reunion.Agendas}</p>
            </div>
          )}
          {reunion.Descripcion && (
            <div>
              <p className="text-xs font-medium text-surface-500 mb-1">Descripción</p>
              <p className="text-sm text-surface-700 whitespace-pre-wrap">{reunion.Descripcion}</p>
            </div>
          )}
        </div>
      )}

      {reunion.Usuario_nombre && (
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-surface-800 mb-2">Registro</h2>
          <p className="text-sm text-surface-600">
            Creado por: <span className="font-medium">{reunion.Usuario_nombre}</span>
          </p>
        </div>
      )}
    </motion.div>
  );
};

export default ReunionDetailPage;
