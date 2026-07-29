import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit2, Calendar, Phone, MapPin, User, Download, Hash, CreditCard, DollarSign, FileText, RotateCcw, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import sociosService from '../services/sociosService';
import aportesService from '../services/aportesService';
import prestamosService from '../services/prestamosService';
import reportesPdfService from '../services/reportesPdfService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const ESTADO_MAP = { A: 'ACTIVO', I: 'INACTIVO', R: 'RETIRADO', S: 'SUSPENDIDO' };
const ESTADO_CIVIL_MAP = { S: 'Soltero/a', C: 'Casado/a', D: 'Divorciado/a', V: 'Viudo/a', U: 'Unión Libre' };
const ESTADO_BADGE = { A: 'badge-success', I: 'badge-neutral', R: 'badge-danger', S: 'badge-warning' };

const SocioDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useAppToast();
  const [socio, setSocio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reactivating, setReactivating] = useState(false);
  const [confirmReactivar, setConfirmReactivar] = useState(false);
  const [financialData, setFinancialData] = useState({ totalAportes: 0, cantidadAportes: 0, prestamosActivos: 0, saldoPendiente: 0 });
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => { loadSocio(); loadFinancialData(); }, [id]);

  const loadSocio = async () => {
    try { const d = await sociosService.getById(id); setSocio(d); }
    catch { setError('Error al cargar datos del socio'); }
    finally { setLoading(false); }
  };

  const loadFinancialData = async () => {
    try {
      const [aportesResult, prestamosResult] = await Promise.allSettled([aportesService.getBySocio(id), prestamosService.getAll({ socio_id: id, estado: 'DESEMBOLSADO' })]);
      let totalAportes = 0, cantidadAportes = 0;
      if (aportesResult.status === 'fulfilled') {
        const a = Array.isArray(aportesResult.value) ? aportesResult.value : aportesResult.value.aportes || [];
        cantidadAportes = a.length;
        totalAportes = a.reduce((s, x) => s + parseFloat(x.Monto || x.monto || 0), 0);
      }
      let prestamosActivos = 0, saldoPendiente = 0;
      if (prestamosResult.status === 'fulfilled') {
        const p = Array.isArray(prestamosResult.value) ? prestamosResult.value : prestamosResult.value.prestamos || [];
        prestamosActivos = p.length;
        saldoPendiente = p.reduce((s, x) => s + parseFloat(x.saldo_pendiente || 0), 0);
      }
      setFinancialData({ totalAportes, cantidadAportes, prestamosActivos, saldoPendiente });
    } catch (err) {
      console.error('Error al cargar datos financieros del socio:', err);
    }
  };

  const handleReactivar = async () => {
    try {
      setReactivating(true);
      await sociosService.update(id, { ...socio, Estado: 'A' });
      toast.success('Socio reactivado exitosamente.');
      setConfirmReactivar(false);
      loadSocio();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al reactivar socio.');
    } finally {
      setReactivating(false);
    }
  };

  const formatDate = (d) => { if (!d) return '-'; try { return new Date(d).toLocaleDateString('es-PE'); } catch { return '-'; } };
  const formatCurrency = (a) => `S/ ${Number(a || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const handleDownloadFicha = async () => { try { setDownloadingPdf(true); await reportesPdfService.downloadFichaSocio(id); toast.success('Ficha PDF descargada.'); } catch (e) { toast.error('Error al descargar ficha.'); } finally { setDownloadingPdf(false); } };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent" /></div>;
  if (error) return <div className="text-center py-12"><p className="text-red-600 dark:text-red-400 mb-4">{error}</p><button onClick={() => navigate('/socios')} className="text-primary-600 dark:text-primary-400 hover:underline">Volver</button></div>;
  if (!socio) return <div className="text-center py-12"><p className="text-surface-400 dark:text-surface-500">Socio no encontrado</p></div>;

  const isInactive = socio.Estado !== 'A';
  const canEdit = user.Rol === 'ADMINISTRADOR' || user.Rol === 'PRESIDENTE';
  const saldo = financialData.totalAportes - financialData.saldoPendiente;
  const googleMapsUrl = socio.Direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(socio.Direccion + ', Peru')}` : null;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/socios')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors"><ArrowLeft size={18} /></button>
          <div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">{socio.Nombres} {socio.Apellido_paterno} {socio.Apellido_materno || ''}</h1>
            <p className="text-sm text-surface-500 dark:text-surface-400">{socio.Codigo} · DNI: {socio.Dni}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`${ESTADO_BADGE[socio.Estado] || 'badge-neutral'}`}>{ESTADO_MAP[socio.Estado] || socio.Estado}</span>
          {isInactive && canEdit && (
            <button onClick={() => setConfirmReactivar(true)} disabled={reactivating} className="btn-pill bg-emerald-50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 flex items-center gap-2 disabled:opacity-50">
              <RotateCcw size={16} />Reactivar
            </button>
          )}
          <button onClick={handleDownloadFicha} disabled={downloadingPdf} className="btn-pill bg-red-50 text-red-600 dark:text-red-400 hover:bg-red-100 flex items-center gap-2">
            <Download size={16} />{downloadingPdf ? 'Descargando...' : 'Ficha PDF'}
          </button>
          {canEdit && (
            <Link to={`/socios/${id}/editar`} className="btn-pill-primary flex items-center gap-2"><Edit2 size={16} />Editar</Link>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2">
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-5 pb-3 border-b border-surface-100/60 dark:border-surface-700/50">Información Personal</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { icon: Hash, label: 'Código', value: socio.Codigo },
                { icon: User, label: 'DNI', value: socio.Dni },
                { icon: Calendar, label: 'Fecha de Nacimiento', value: formatDate(socio.Fecha_nacimiento) },
                { icon: User, label: 'Género', value: socio.Genero === 'M' ? 'Masculino' : socio.Genero === 'F' ? 'Femenino' : socio.Genero },
                { icon: User, label: 'Estado Civil', value: ESTADO_CIVIL_MAP[socio.Estado_Civil] || socio.Estado_Civil },
                { icon: Calendar, label: 'Fecha de Ingreso', value: formatDate(socio.Fecha_ingreso) },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <item.icon className="text-surface-400 dark:text-surface-500 mt-0.5" size={18} />
                  <div><p className="text-xs text-surface-500 dark:text-surface-400 uppercase tracking-wide">{item.label}</p><p className="font-medium text-surface-800 dark:text-surface-200">{item.value || '-'}</p></div>
                </div>
              ))}
            </div>
            {socio.Direccion && (
              <div className="mt-5 pt-4 border-t border-surface-100/60 dark:border-surface-700/50">
                <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 group">
                  <MapPin className="text-surface-400 dark:text-surface-500 mt-0.5 group-hover:text-primary-500 transition-colors" size={18} />
                  <div className="min-w-0">
                    <p className="text-xs text-surface-500 dark:text-surface-400 uppercase tracking-wide">Dirección</p>
                    <p className="font-medium text-surface-800 dark:text-surface-200 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors flex items-center gap-1.5">
                      {socio.Direccion}
                      <ExternalLink size={13} className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </p>
                  </div>
                </a>
              </div>
            )}
          </div>
        </motion.div>

        <div className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-6">
            <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-4 pb-3 border-b border-surface-100/60 dark:border-surface-700/50">Contacto</h2>
            <div className="flex items-start gap-3">
              <Phone className="text-surface-400 dark:text-surface-500 mt-0.5" size={18} />
              <div>
                <p className="text-xs text-surface-500 dark:text-surface-400 uppercase tracking-wide">Teléfono</p>
                {socio.Telefono ? (
                  <a href={`tel:+51${socio.Telefono}`} className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors flex items-center gap-1.5">
                    {socio.Telefono}
                    <ExternalLink size={13} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ) : (
                  <p className="font-medium text-surface-400 dark:text-surface-500">-</p>
                )}
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
            <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-4 pb-3 border-b border-surface-100/60 dark:border-surface-700/50">Resumen Financiero</h2>
            <div className="space-y-3">
              <Link to={`/aportes?socio_id=${id}`} className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/60 hover:bg-emerald-100/60 transition-colors">
                <div className="flex items-center gap-2"><DollarSign size={16} className="text-emerald-600 dark:text-emerald-400" /><span className="text-sm text-surface-600 dark:text-surface-400">Aportes ({financialData.cantidadAportes})</span></div>
                <span className="font-bold text-emerald-700 text-sm">{formatCurrency(financialData.totalAportes)}</span>
              </Link>
              <Link to={`/prestamos?socio_id=${id}`} className="flex items-center justify-between p-3 rounded-xl bg-amber-50/60 hover:bg-amber-100/60 transition-colors">
                <div className="flex items-center gap-2"><CreditCard size={16} className="text-amber-600" /><span className="text-sm text-surface-600 dark:text-surface-400">Préstamos ({financialData.prestamosActivos})</span></div>
                <span className="font-bold text-amber-700 text-sm">{formatCurrency(financialData.saldoPendiente)}</span>
              </Link>
              <div className="flex items-center justify-between p-3 rounded-xl bg-primary-50/60">
                <div className="flex items-center gap-2"><FileText size={16} className="text-primary-600 dark:text-primary-400" /><span className="text-sm font-medium text-surface-700 dark:text-surface-300">Saldo Neto</span></div>
                <span className={`font-bold text-sm ${saldo >= 0 ? 'text-primary-700' : 'text-red-600 dark:text-red-400'}`}>{formatCurrency(saldo)}</span>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass-card p-6">
            <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-4 pb-3 border-b border-surface-100/60 dark:border-surface-700/50">Estado de Cuenta</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between"><span className="text-sm text-surface-500 dark:text-surface-400">Estado</span><span className={`${ESTADO_BADGE[socio.Estado] || 'badge-neutral'}`}>{ESTADO_MAP[socio.Estado] || socio.Estado}</span></div>
              <div className="flex items-center justify-between"><span className="text-sm text-surface-500 dark:text-surface-400">Fecha de Ingreso</span><span className="text-sm font-medium text-surface-800 dark:text-surface-200">{formatDate(socio.Fecha_ingreso)}</span></div>
            </div>
          </motion.div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmReactivar}
        title="Reactivar socio"
        message={`¿Desea reactivar al socio ${socio?.Nombres || ''}? Se cambiará su estado a ACTIVO.`}
        confirmLabel="Sí, Reactivar"
        cancelLabel="Cancelar"
        type="info"
        loading={reactivating}
        onConfirm={handleReactivar}
        onCancel={() => setConfirmReactivar(false)}
      />
    </div>
  );
};

export default SocioDetailPage;
