import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, DollarSign, CheckCircle, Clock, AlertTriangle, CreditCard, Check, X, Download, Ban, FileSpreadsheet, Filter } from 'lucide-react';
import * as XLSX from 'xlsx';
import prestamosService from '../services/prestamosService';
import cuotasService from '../services/cuotasService';
import pagosService from '../services/pagosService';
import reportesPdfService from '../services/reportesPdfService';
import { useAppToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';

const ESTADO_CUOTA_STYLES = {
  PENDIENTE: 'badge-warning',
  PARCIAL: 'badge-info',
  PAGADA: 'badge-success',
  VENCIDA: 'badge-danger'
};

const ESTADO_PRESTAMO_STYLES = {
  SOLICITADO: 'badge-warning',
  APROBADO: 'badge-info',
  DESEMBOLSADO: 'badge-success',
  CANCELADO: 'badge-neutral',
  MORA: 'badge-danger',
  RECHAZADO: 'badge-danger'
};

const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'YAPE', label: 'Yape' },
  { value: 'PLIN', label: 'Plin' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'DEPOSITO', label: 'Depósito' }
];

const SkeletonDetail = () => (
  <div className="animate-pulse space-y-6">
    <div className="flex items-center gap-4">
      <div className="h-10 w-10 bg-surface-200 rounded-xl" />
      <div className="space-y-2">
        <div className="h-6 bg-surface-200 rounded w-48" />
        <div className="h-4 bg-surface-200 rounded w-36" />
      </div>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="glass-card p-5">
          <div className="h-4 bg-surface-200 rounded w-20 mb-2" />
          <div className="h-6 bg-surface-200 rounded w-28" />
        </div>
      ))}
    </div>
    <div className="glass-card p-6">
      <div className="h-6 bg-surface-200 rounded w-48 mb-4" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-10 bg-surface-100 rounded" />
        ))}
      </div>
    </div>
  </div>
);

const PrestamoDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useAppToast();
  const [prestamo, setPrestamo] = useState(null);
  const [cuotas, setCuotas] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedCuota, setSelectedCuota] = useState(null);
  const [paymentData, setPaymentData] = useState({
    Monto: '',
    Metodo_pago: 'EFECTIVO',
    numero_operacion: '',
    Numero_comprobante: ''
  });
  const [payingLoading, setPayingLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState({ open: false, type: '', data: null, loading: false });
  const [lastPagoId, setLastPagoId] = useState(null);
  const [cuotaFilter, setCuotaFilter] = useState('TODAS');

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = user.Rol;
  const canAccion = userRole === 'ADMINISTRADOR' || userRole === 'PRESIDENTE';
  const canDesembolsar = userRole === 'ADMINISTRADOR' || userRole === 'TESORERO';
  const canAnularPago = userRole === 'ADMINISTRADOR' || userRole === 'TESORERO';

  useEffect(() => {
    loadPrestamo();
  }, [id]);

  const loadPrestamo = async () => {
    try {
      setLoading(true);
      const [prestamoData, cuotasData, pagosData] = await Promise.all([
        prestamosService.getById(id),
        cuotasService.getByPrestamo(id).catch(() => []),
        pagosService.getByPrestamo(id).catch(() => [])
      ]);
      setPrestamo(prestamoData);
      setCuotas(Array.isArray(cuotasData) ? cuotasData : cuotasData?.cuotas || []);
      setPagos(Array.isArray(pagosData) ? pagosData : pagosData?.pagos || []);
    } catch (err) {
      setError('Error al cargar préstamo');
    } finally {
      setLoading(false);
    }
  };

  const handleAprobar = () => {
    if (!canAccion) return;
    setConfirmAction({ open: true, type: 'aprobar', data: null, loading: false });
  };

  const handleDesembolsar = () => {
    if (!canDesembolsar) return;
    setConfirmAction({ open: true, type: 'desembolsar', data: null, loading: false });
  };

  const handleRechazar = () => {
    if (!canAccion) return;
    setConfirmAction({ open: true, type: 'rechazar', data: null, loading: false });
  };

  const handleCancelar = () => {
    if (!canDesembolsar) return;
    setConfirmAction({ open: true, type: 'cancelar', data: null, loading: false });
  };

  const handleAnularPago = (pago) => {
    if (!canAnularPago) return;
    setConfirmAction({ open: true, type: 'anular_pago', data: pago, loading: false });
  };

  const confirmActionExec = async () => {
    const { type, data } = confirmAction;
    setConfirmAction((prev) => ({ ...prev, loading: true }));
    try {
      if (type === 'aprobar') {
        await prestamosService.aprobar(id);
        toast.success('Préstamo aprobado.');
      } else if (type === 'desembolsar') {
        await prestamosService.desembolsar(id);
        toast.success('Préstamo desembolsado.');
      } else if (type === 'rechazar') {
        await prestamosService.rechazar(id);
        toast.success('Préstamo rechazado.');
      } else if (type === 'cancelar') {
        await prestamosService.cancelar(id);
        toast.success('Préstamo cancelado. Se reversó el desembolso en caja.');
      } else if (type === 'anular_pago') {
        await pagosService.delete(data.idPagos);
        toast.success('Pago anulado. Se reversó el movimiento en caja.');
      }
      setConfirmAction({ open: false, type: '', data: null, loading: false });
      loadPrestamo();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error en la operación';
      toast.error(msg);
      setConfirmAction((prev) => ({ ...prev, loading: false }));
    }
  };

  const openPaymentModal = (cuota) => {
    const montoPagado = pagos.filter(p => p.Cuotas_idCuotas === cuota.idCuotas && p.Estado === 'REGISTRADO').reduce((sum, p) => sum + Number(p.Monto), 0);
    const pendiente = Number(cuota.Total) - montoPagado;
    setSelectedCuota(cuota);
    setPaymentData({
      Monto: pendiente.toFixed(2),
      Metodo_pago: 'EFECTIVO',
      numero_operacion: '',
      Numero_comprobante: ''
    });
    setShowPaymentModal(true);
  };

  const handlePayCuota = async () => {
    if (!selectedCuota || !paymentData.Monto) return;
    const montoNum = parseFloat(paymentData.Monto);
    if (isNaN(montoNum) || montoNum <= 0) {
      toast.error('Ingrese un monto válido mayor a 0');
      return;
    }
    const montoPagado = pagos.filter(p => p.Cuotas_idCuotas === selectedCuota.idCuotas && p.Estado === 'REGISTRADO').reduce((sum, p) => sum + Number(p.Monto), 0);
    const pendiente = Number(selectedCuota.Total) - montoPagado;
    if (montoNum > pendiente) {
      toast.error(`El monto no puede exceder el pendiente: S/ ${pendiente.toFixed(2)}`);
      return;
    }
    try {
      setPayingLoading(true);
      const result = await pagosService.create({
        Cuotas_idCuotas: selectedCuota.idCuotas,
        Cuotas_Prestamo_idPrestamo: Number(id),
        Monto: montoNum,
        Metodo_pago: paymentData.Metodo_pago,
        numero_operacion: paymentData.numero_operacion || null,
        Numero_comprobante: paymentData.Numero_comprobante || null,
        Fecha_pago: new Date().toISOString().split('T')[0]
      });
      setLastPagoId(result.id);
      toast.success('Pago registrado exitosamente.');
      setShowPaymentModal(false);
      setSelectedCuota(null);
      loadPrestamo();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al registrar pago');
    } finally {
      setPayingLoading(false);
    }
  };

  const exportAmortizacionExcel = () => {
    if (cuotas.length === 0) return toast.info('No hay cuotas para exportar.');
    const rows = cuotas.map(c => ({
      'Cuota N°': c.Numero_cuota,
      'Capital': Number(c.Capital),
      'Interés': Number(c.Interes),
      'Mora': Number(c.mora_calculada || c.mora || 0),
      'Total': Number(c.Total),
      'Vencimiento': c.Fecha_Vencimiento ? new Date(c.Fecha_Vencimiento).toLocaleDateString('es-PE') : '',
      'Estado': c.Estado,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Amortización');
    XLSX.writeFile(wb, `amortizacion_${prestamo.Numero}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Excel de amortización exportado.');
  };

  const exportAmortizacionPdf = async () => {
    if (cuotas.length === 0) return toast.info('No hay cuotas para exportar.');
    try {
      const headers = ['Cuota N°', 'Capital', 'Interés', 'Mora', 'Total', 'Vencimiento', 'Estado'];
      const rows = cuotas.map(c => [
        c.Numero_cuota,
        `S/ ${Number(c.Capital).toFixed(2)}`,
        `S/ ${Number(c.Interes).toFixed(2)}`,
        `S/ ${Number(c.mora_calculada || c.mora || 0).toFixed(2)}`,
        `S/ ${Number(c.Total).toFixed(2)}`,
        c.Fecha_Vencimiento ? new Date(c.Fecha_Vencimiento).toLocaleDateString('es-PE') : '',
        c.Estado,
      ]);
      await reportesPdfService.downloadPdf(`Tabla Amortización - ${prestamo.Numero}`, headers, rows, `amortizacion_${prestamo.Numero}_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('PDF de amortización exportado.');
    } catch {
      toast.error('Error al exportar PDF.');
    }
  };

  const confirmMessages = {
    aprobar: { title: 'Aprobar Préstamo', message: '¿Estás seguro de aprobar este préstamo?' },
    desembolsar: { title: 'Desembolsar Préstamo', message: '¿Confirmar desembolso? Se registrará un egreso en caja.' },
    rechazar: { title: 'Rechazar Préstamo', message: '¿Estás seguro de rechazar este préstamo?' },
    cancelar: { title: 'Cancelar Préstamo', message: '¿Estás seguro de cancelar este préstamo desembolsado? Se reversará el desembolso en caja.' },
    anular_pago: { title: 'Anular Pago', message: `¿Estás seguro de anular el pago #${confirmAction.data?.idPagos}? Se reversará el movimiento en caja.` },
  };

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <SkeletonDetail />
      </motion.div>
    );
  }

  if (error || !prestamo) {
    return (
      <div className="text-center py-12">
        <AlertTriangle size={48} className="mx-auto text-surface-400 dark:text-surface-500 mb-4" />
        <p className="text-red-600 dark:text-red-400 text-lg font-medium">{error || 'Préstamo no encontrado'}</p>
        <button onClick={() => navigate('/prestamos')} className="mt-4 btn-pill-primary">
          Volver a la lista
        </button>
      </div>
    );
  }

  const cuotasPagadas = cuotas.filter(c => c.Estado === 'PAGADA').length;
  const totalCuotas = cuotas.length;
  const progreso = totalCuotas > 0 ? (cuotasPagadas / totalCuotas) * 100 : 0;

  const cuotaStatusCounts = useMemo(() => {
    const counts = { PENDIENTE: 0, PAGADA: 0, EN_MORA: 0, PARCIAL: 0 };
    for (const c of cuotas) {
      if (c.Estado === 'PAGADA') counts.PAGADA++;
      else if (c.Estado === 'PARCIAL') counts.PARCIAL++;
      else if (c.dias_mora_calculada > 0) counts.EN_MORA++;
      else counts.PENDIENTE++;
    }
    return counts;
  }, [cuotas]);

  const filteredCuotas = useMemo(() => {
    if (cuotaFilter === 'TODAS') return cuotas;
    if (cuotaFilter === 'EN_MORA') return cuotas.filter(c => c.Estado !== 'PAGADA' && c.dias_mora_calculada > 0);
    if (cuotaFilter === 'PENDIENTE') return cuotas.filter(c => c.Estado === 'PENDIENTE' && (!c.dias_mora_calculada || c.dias_mora_calculada === 0));
    if (cuotaFilter === 'PAGADA') return cuotas.filter(c => c.Estado === 'PAGADA');
    return cuotas;
  }, [cuotas, cuotaFilter]);

  const getCuotaBadge = (estado, cuota) => {
    let style = ESTADO_CUOTA_STYLES[estado] || 'badge-neutral';
    if (estado !== 'PAGADA' && cuota?.dias_mora_calculada > 0) {
      style = 'badge-danger';
    }
    return (
      <span className={`${style}`}>
        {estado !== 'PAGADA' && cuota?.dias_mora_calculada > 0 ? 'EN MORA' : estado}
      </span>
    );
  };

  const getPagoBadge = (estado) => {
    const styles = { REGISTRADO: 'badge-success', ANULADO: 'badge-danger' };
    return <span className={`${styles[estado] || 'badge-neutral'}`}>{estado}</span>;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/prestamos')} className="p-2.5 rounded-xl bg-gray-100 dark:bg-surface-700 border border-gray-200 dark:border-surface-600 hover:bg-gray-200 dark:hover:bg-surface-600 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200">Préstamo {prestamo.Numero}</h1>
            <p className="text-surface-500 dark:text-surface-400">
              <Link to={`/socios/${prestamo.Socio_idSocio}`} className="hover:text-primary-600 dark:hover:text-primary-400 hover:underline transition-colors">
                {prestamo.socio_nombres} {prestamo.socio_apellido_paterno} {prestamo.socio_apellido_materno}
              </Link>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {prestamo.Estado === 'SOLICITADO' && canAccion && (
            <>
              <button onClick={handleAprobar} className="btn-pill-primary flex items-center gap-2">
                <Check size={18} /> Aprobar
              </button>
              <button onClick={handleRechazar} className="btn-pill-danger flex items-center gap-2">
                <X size={18} /> Rechazar
              </button>
            </>
          )}
          {prestamo.Estado === 'APROBADO' && canDesembolsar && (
            <button onClick={handleDesembolsar} className="btn-pill-primary flex items-center gap-2">
              <DollarSign size={18} /> Desembolsar
            </button>
          )}
          {prestamo.Estado === 'DESEMBOLSADO' && canDesembolsar && (
            <button onClick={handleCancelar} className="btn-pill-danger flex items-center gap-2">
              <Ban size={18} /> Cancelar
            </button>
          )}
          <span className={`${ESTADO_PRESTAMO_STYLES[prestamo.Estado] || 'badge-neutral'} self-center`}>
            {prestamo.Estado}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-2">
              <DollarSign size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Monto Original</p>
              <p className="text-xl font-bold text-surface-800 dark:text-surface-200">S/ {Number(prestamo.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-500/10 p-2">
              <DollarSign size={20} className="text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Saldo Pendiente</p>
              <p className="text-xl font-bold text-primary-600 dark:text-primary-400">S/ {Number(prestamo.saldo_pendiente || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-500/10 p-2">
              <CreditCard size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Tasa / Cuotas</p>
              <p className="text-xl font-bold text-surface-800 dark:text-surface-200">{prestamo.tasa_interes}% / {prestamo.numero_cuotas}</p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <p className="text-sm text-surface-500 dark:text-surface-400 mb-1">Progreso de Pago</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-surface-200 rounded-full h-2">
              <div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${progreso}%` }} />
            </div>
            <span className="text-sm font-medium text-surface-800 dark:text-surface-200">{cuotasPagadas}/{totalCuotas}</span>
          </div>
          <p className="text-xs text-surface-400 dark:text-surface-500 mt-1">{progreso.toFixed(0)}% completado</p>
        </div>
      </div>

      {totalCuotas > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { key: 'TODAS', label: 'Total', count: totalCuotas, activeColor: 'border-primary-400 dark:border-primary-500 bg-primary-50 dark:bg-primary-900/20' },
            { key: 'PENDIENTE', label: 'Pendientes', count: cuotaStatusCounts.PENDIENTE, activeColor: 'border-amber-400 dark:border-amber-500 bg-amber-50 dark:bg-amber-900/20' },
            { key: 'EN_MORA', label: 'En Mora', count: cuotaStatusCounts.EN_MORA, activeColor: 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/20' },
            { key: 'PAGADA', label: 'Pagadas', count: cuotaStatusCounts.PAGADA, activeColor: 'border-emerald-400 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => setCuotaFilter(s.key)}
              className={`p-3 rounded-xl border-2 transition-all text-left ${cuotaFilter === s.key ? s.activeColor : 'border-gray-200 dark:border-surface-700 hover:border-gray-300 dark:hover:border-surface-600'}`}
            >
              <p className="text-xs font-medium text-gray-500 dark:text-surface-400">{s.label}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-surface-100 mt-0.5">{s.count}</p>
            </button>
          ))}
        </div>
      )}

      <div className="glass-card mb-6">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200">Tabla de Amortización (Cuotas)</h2>
          <div className="flex gap-2">
            <button onClick={exportAmortizacionExcel} className="btn-pill bg-emerald-50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 flex items-center gap-1.5">
              <FileSpreadsheet size={14} /> Excel
            </button>
            <button onClick={exportAmortizacionPdf} className="btn-pill bg-red-50 text-red-600 dark:text-red-400 hover:bg-red-100 flex items-center gap-1.5">
              <Download size={14} /> PDF
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Cuota N°</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Capital</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Interés</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Mora</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Total</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Vencimiento</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {filteredCuotas.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-surface-400 dark:text-surface-500">
                    <Clock size={32} className="mx-auto mb-2 text-surface-300" />
                    <p className="font-medium text-surface-500 dark:text-surface-400">
                      {cuotaFilter === 'TODAS' ? 'No hay cuotas registradas' : 'No hay cuotas con este filtro'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCuotas.map((cuota) => {
                  const montoPagado = pagos.filter(p => p.Cuotas_idCuotas === cuota.idCuotas && p.Estado === 'REGISTRADO').reduce((sum, p) => sum + Number(p.Monto), 0);
                  const pendiente = Number(cuota.Total) - montoPagado;
                  return (
                    <tr key={cuota.idCuotas} className="hover:bg-surface-50/60 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-surface-800 dark:text-surface-200">{cuota.Numero_cuota}</td>
                      <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">S/ {Number(cuota.Capital).toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">S/ {Number(cuota.Interes).toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm">
                        {Number(cuota.mora_calculada || cuota.mora || 0) > 0 ? (
                          <span className="text-red-600 dark:text-red-400 font-medium">S/ {Number(cuota.mora_calculada || cuota.mora).toFixed(2)}</span>
                        ) : (
                          <span className="text-surface-400 dark:text-surface-500">S/ 0.00</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-surface-800 dark:text-surface-200">S/ {Number(cuota.Total).toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">
                        {cuota.Fecha_Vencimiento ? new Date(cuota.Fecha_Vencimiento).toLocaleDateString('es-PE') : '-'}
                      </td>
                      <td className="px-4 py-3">{getCuotaBadge(cuota.Estado, cuota)}</td>
                      <td className="px-4 py-3 text-center">
                        {cuota.Estado !== 'PAGADA' && prestamo.Estado === 'DESEMBOLSADO' && (
                          <button
                            onClick={() => openPaymentModal(cuota)}
                            className="btn-pill-primary text-sm"
                          >
                            Pagar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass-card mb-6">
        <div className="p-4 border-b border-surface-100/60 dark:border-surface-700/50">
          <h2 className="text-lg font-semibold text-surface-800 dark:text-surface-200">Historial de Pagos</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="table-soft w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">N° Recibo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Fecha</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Monto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Método</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Operación</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-surface-500 dark:text-surface-400 uppercase">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {pagos.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-surface-400 dark:text-surface-500">
                    <DollarSign size={32} className="mx-auto mb-2 text-surface-300" />
                    <p className="font-medium text-surface-500 dark:text-surface-400">No hay pagos registrados</p>
                  </td>
                </tr>
              ) : (
                pagos.map((pago) => (
                  <tr key={pago.idPagos} className="hover:bg-surface-50/60 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-surface-800 dark:text-surface-200">{pago.numero_recibo || `#${pago.idPagos}`}</td>
                    <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">
                      {pago.Fecha_pago ? new Date(pago.Fecha_pago).toLocaleDateString('es-PE') : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-semibold text-green-600">S/ {Number(pago.Monto).toFixed(2)}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">{pago.Metodo_pago}</td>
                    <td className="px-4 py-3 text-sm text-surface-800 dark:text-surface-200">{pago.numero_operacion || '-'}</td>
                    <td className="px-4 py-3">{getPagoBadge(pago.Estado)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => reportesPdfService.downloadComprobantePago(pago.idPagos)}
                          className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                          title="Descargar comprobante"
                        >
                          <Download size={16} />
                        </button>
                        {pago.Estado === 'REGISTRADO' && canAnularPago && (
                          <button
                            onClick={() => handleAnularPago(pago)}
                            className="p-2 rounded-xl text-surface-400 dark:text-surface-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Anular pago"
                          >
                            <Ban size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass-card p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4 text-surface-800 dark:text-surface-200">Registrar Pago - Cuota {selectedCuota?.Numero_cuota}</h3>
            {selectedCuota && (
              <div className="bg-primary-50/60 rounded-xl p-3 mb-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-surface-600 dark:text-surface-400">Total cuota:</span>
                  <span className="font-medium">S/ {Number(selectedCuota.Total).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold text-primary-700 border-t border-primary-200/50 pt-1 mt-1">
                  <span>Pendiente:</span>
                  <span>S/ {parseFloat(paymentData.Monto).toFixed(2)}</span>
                </div>
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-800 dark:text-surface-200 mb-2">Monto a Pagar (S/.)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500 dark:text-surface-400 font-medium">S/.</span>
                  <input
                    type="number"
                    value={paymentData.Monto}
                    onChange={(e) => setPaymentData({ ...paymentData, Monto: e.target.value })}
                    step="0.01"
                    min="0"
                    className="input-soft w-full pl-12 pr-4 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-800 dark:text-surface-200 mb-2">Método de Pago</label>
                <select
                  value={paymentData.Metodo_pago}
                  onChange={(e) => setPaymentData({ ...paymentData, Metodo_pago: e.target.value })}
                  className="select-soft w-full px-4 py-2"
                >
                  {METODOS_PAGO.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-800 dark:text-surface-200 mb-2">N° Operación</label>
                <input
                  type="text"
                  value={paymentData.numero_operacion}
                  onChange={(e) => setPaymentData({ ...paymentData, numero_operacion: e.target.value })}
                  className="input-soft w-full px-4 py-2"
                  placeholder="Opcional"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-800 dark:text-surface-200 mb-2">N° Comprobante</label>
                <input
                  type="text"
                  value={paymentData.Numero_comprobante}
                  onChange={(e) => setPaymentData({ ...paymentData, Numero_comprobante: e.target.value })}
                  className="input-soft w-full px-4 py-2"
                  placeholder="Opcional"
                />
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-6">
              <button onClick={() => setShowPaymentModal(false)} className="btn-pill-secondary">
                Cancelar
              </button>
              <button onClick={handlePayCuota} disabled={payingLoading} className="btn-pill-primary flex items-center gap-2 disabled:opacity-50">
                {payingLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                ) : 'Confirmar Pago'}
              </button>
            </div>
          </div>
        </div>
      )}

      {lastPagoId && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500"><CheckCircle size={18} className="text-white" /></div>
            <div>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Pago registrado exitosamente</p>
              <p className="text-xs text-emerald-600 dark:text-emerald-500">Recibo N° {lastPagoId}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => reportesPdfService.downloadComprobantePago(lastPagoId)} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium">
              <Download size={15} />Descargar Comprobante
            </button>
            <button onClick={() => setLastPagoId(null)} className="p-2 text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded-lg transition-colors">
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}

      <ConfirmationModal
        isOpen={confirmAction.open}
        onClose={() => setConfirmAction({ open: false, type: '', data: null, loading: false })}
        onConfirm={confirmActionExec}
        title={confirmMessages[confirmAction.type]?.title || ''}
        message={confirmMessages[confirmAction.type]?.message || ''}
        confirmText={confirmAction.type === 'rechazar' || confirmAction.type === 'anular_pago' ? 'Confirmar' : 'Confirmar'}
        type={confirmAction.type === 'rechazar' || confirmAction.type === 'cancelar' || confirmAction.type === 'anular_pago' ? 'danger' : 'primary'}
        loading={confirmAction.loading}
      />
    </motion.div>
  );
};

export default PrestamoDetailPage;
