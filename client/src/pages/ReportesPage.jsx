import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Users, CreditCard, DollarSign, TrendingUp, AlertTriangle, Download } from 'lucide-react';
import reportesService from '../services/reportesService';
import reportesPdfService from '../services/reportesPdfService';
import sociosService from '../services/sociosService';
import { useAppToast } from '../context/ToastContext';

const TABS = [
  { key: 'financiero', label: 'Resumen Financiero', icon: TrendingUp },
  { key: 'aportes', label: 'Aportes por Mes', icon: DollarSign },
  { key: 'prestamos', label: 'Préstamos con Saldo', icon: CreditCard },
  { key: 'cuenta', label: 'Estado de Cuenta', icon: Users },
];

const MESES = [
  { value: '01', label: 'Enero' }, { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' }, { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' }, { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' }, { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' }, { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' }
];

const Card = ({ title, value, color = 'text-surface-800 dark:text-surface-200' }) => (
  <div className="glass-card p-5">
    <p className="text-sm text-surface-500 dark:text-surface-400">{title}</p>
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
  </div>
);

const ReportesPage = () => {
  const [activeTab, setActiveTab] = useState('financiero');
  const [loading, setLoading] = useState(false);
  const toast = useAppToast();

  const now = new Date();
  const [mesSeleccionado, setMesSeleccionado] = useState(String(now.getMonth() + 1).padStart(2, '0'));
  const [yearSeleccionado, setYearSeleccionado] = useState(String(now.getFullYear()));
  const [socioId, setSocioId] = useState('');
  const [socios, setSocios] = useState([]);

  const [dataFinanciero, setDataFinanciero] = useState(null);
  const [dataAportes, setDataAportes] = useState(null);
  const [dataPrestamos, setDataPrestamos] = useState(null);
  const [dataCuenta, setDataCuenta] = useState(null);

  useEffect(() => {
    sociosService.getAll({ limit: 200 }).then(d => setSocios(d.socios || [])).catch(() => {});
  }, []);

  const loadFinanciero = useCallback(async () => {
    setLoading(true);
    try { const d = await reportesService.getResumenFinanciero(); setDataFinanciero(d); } catch (e) { toast.error('Error al cargar resumen financiero.'); }
    setLoading(false);
  }, []);

  const loadAportes = useCallback(async () => {
    setLoading(true);
    try {
      const mes = `${yearSeleccionado}-${mesSeleccionado}`;
      const d = await reportesService.getAportesPorMes(mes); setDataAportes(d);
    } catch (e) { toast.error('Error al cargar aportes por mes.'); }
    setLoading(false);
  }, [mesSeleccionado, yearSeleccionado]);

  const loadPrestamos = useCallback(async () => {
    setLoading(true);
    try { const d = await reportesService.getPrestamosConSaldo(); setDataPrestamos(d); } catch (e) { toast.error('Error al cargar préstamos con saldo.'); }
    setLoading(false);
  }, []);

  const loadCuenta = useCallback(async () => {
    if (!socioId) return;
    setLoading(true);
    try { const d = await reportesService.getEstadoCuenta(socioId); setDataCuenta(d); } catch (e) { toast.error('Error al cargar estado de cuenta.'); }
    setLoading(false);
  }, [socioId]);

  useEffect(() => {
    if (activeTab === 'financiero') loadFinanciero();
    else if (activeTab === 'aportes') loadAportes();
    else if (activeTab === 'prestamos') loadPrestamos();
    else if (activeTab === 'cuenta') loadCuenta();
  }, [activeTab, loadFinanciero, loadAportes, loadPrestamos, loadCuenta]);

  const currentYear = now.getFullYear();
  const years = [currentYear, currentYear - 1];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <h1 className="text-2xl font-bold text-surface-800 dark:text-surface-200 mb-6">Reportes</h1>

      <div className="flex gap-2 mb-6 flex-wrap">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.key ? 'btn-pill-primary' : 'btn-pill-secondary'
              }`}>
              <Icon size={18} />{tab.label}
            </button>
          );
        })}
      </div>

      {loading && <div className="text-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent mx-auto"></div></div>}

      {/* RESUMEN FINANCIERO */}
      {activeTab === 'financiero' && dataFinanciero && !loading && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={() => { reportesPdfService.downloadResumenFinanciero().then(() => toast.success('PDF descargado.')).catch(() => toast.error('Error al descargar PDF.')); }}
              className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2 px-4 py-2 text-sm">
              <Download size={18} />Descargar PDF
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card title="Total Socios" value={dataFinanciero.total_miembros || 0} color="text-surface-800 dark:text-surface-200" />
            <Card title="Aportes Recibidos" value={`S/ ${Number(dataFinanciero.aportes?.total_recibido || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-green-600" />
            <Card title="Préstamos Desembolsados" value={`S/ ${Number(dataFinanciero.prestamos?.total_desembolsado || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-blue-600" />
            <Card title="Pagos Recibidos" value={`S/ ${Number(dataFinanciero.pagos?.total_recibido || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-purple-600" />
          </div>
          <div className="glass-card p-5">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-4">Estado del Fondo</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">Disponible</p>
                <p className="text-2xl font-bold text-green-600">S/ {Number(dataFinanciero.fondo?.disponible || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
              </div>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">Reserva ({dataFinanciero.configuracion?.porcentaje_reserva || 10}%)</p>
                <p className="text-2xl font-bold text-yellow-600">S/ {Number(dataFinanciero.fondo?.reserva_estimada || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
              </div>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">Patrimonio</p>
                <p className="text-2xl font-bold text-blue-600">S/ {Number(dataFinanciero.fondo?.patrimonio || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
              </div>
            </div>
          </div>
          {dataFinanciero.movimientos?.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-4">Últimos Movimientos</h3>
              <table className="table-soft w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2">Fecha</th><th className="text-left">Tipo</th><th className="text-left">Concepto</th><th className="text-right">Monto</th></tr></thead>
                <tbody>
                  {dataFinanciero.movimientos.slice(0, 10).map((m, i) => (
                    <tr key={i} className="border-b"><td className="py-2">{new Date(m.fecha_movimiento).toLocaleDateString('es-PE')}</td>
                      <td><span className={`px-2 py-1 rounded text-xs font-medium ${m.tipo === 'INGRESO' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{m.tipo}</span></td>
                      <td>{m.concepto}</td>
                      <td className="text-right font-semibold">S/ {Number(m.monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* APORTES POR MES */}
      {activeTab === 'aportes' && dataAportes && !loading && (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex gap-2">
              <select value={mesSeleccionado} onChange={e => setMesSeleccionado(e.target.value)}
                className="select-soft px-3 py-2 text-sm">
                {MESES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select value={yearSeleccionado} onChange={e => setYearSeleccionado(e.target.value)}
                className="select-soft px-3 py-2 text-sm">
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button onClick={() => { reportesPdfService.downloadAportesPorMes(`${yearSeleccionado}-${mesSeleccionado}`).then(() => toast.success('PDF descargado.')).catch(() => toast.error('Error al descargar PDF.')); }}
              className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2 px-4 py-2 text-sm">
              <Download size={18} />Descargar PDF
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card title="Total Miembros" value={dataAportes.total_miembros || 0} />
            <Card title="Recaudado" value={`S/ ${Number(dataAportes.total_recaudado || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-green-600" />
            <Card title="% Cobro" value={`${dataAportes.porcentaje_cobro || 0}%`} color={dataAportes.porcentaje_cobro >= 80 ? 'text-green-600' : 'text-red-600'} />
            <Card title="Morosos" value={dataAportes.miembros_morosos || 0} color="text-red-600" />
          </div>
          {dataAportes.detalle?.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="text-lg font-semibold mb-4">Detalle por Socio</h3>
              <table className="table-soft w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2">Código</th><th className="text-left">Socio</th><th className="text-right">Monto Pagado</th><th className="text-center">Estado</th></tr></thead>
                <tbody>
                  {dataAportes.detalle.map((d, i) => (
                    <tr key={i} className="border-b"><td className="py-2">{d.Codigo}</td><td>{d.Nombres} {d.Apellido_paterno}</td>
                      <td className="text-right font-semibold text-green-600">S/ {Number(d.total_pagado || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                      <td className="text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${d.estado === 'al_dia' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{d.estado === 'al_dia' ? 'AL DÍA' : 'PENDIENTE'}</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PRESTAMOS CON SALDO */}
      {activeTab === 'prestamos' && dataPrestamos && !loading && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={() => { reportesPdfService.downloadPrestamosConSaldo().then(() => toast.success('PDF descargado.')).catch(() => toast.error('Error al descargar PDF.')); }}
              className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2 px-4 py-2 text-sm">
              <Download size={18} />Descargar PDF
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Card title="Préstamos Activos" value={dataPrestamos.total_prestamos_activos || 0} color="text-blue-600" />
            <Card title="Saldo Pendiente" value={`S/ ${Number(dataPrestamos.total_saldo_pendiente || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-red-600" />
            <Card title="Total Desembolsado" value={`S/ ${Number(dataPrestamos.total_desembolsado || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-blue-600" />
          </div>
          {dataPrestamos.prestamos?.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="text-lg font-semibold mb-4">Préstamos Activos</h3>
              <table className="table-soft w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2">N°</th><th className="text-left">Socio</th><th className="text-right">Monto</th><th className="text-right">Saldo</th><th className="text-center">Estado</th></tr></thead>
                <tbody>
                  {dataPrestamos.prestamos.map((p, i) => (
                    <tr key={i} className="border-b"><td className="py-2">{p.Numero}</td><td>{p.Nombres} {p.Apellido_paterno}</td>
                      <td className="text-right">S/ {Number(p.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                      <td className="text-right font-semibold text-red-600">S/ {Number(p.saldo_pendiente).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                      <td className="text-center"><span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">{p.Estado}</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ESTADO DE CUENTA */}
      {activeTab === 'cuenta' && !loading && (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <select value={socioId} onChange={e => setSocioId(e.target.value)}
              className="select-soft flex-1 px-4 py-2">
              <option value="">Seleccionar socio...</option>
              {socios.map(s => <option key={s.idSocio} value={s.idSocio}>{s.Codigo} - {s.Nombres} {s.Apellido_paterno}</option>)}
            </select>
            {socioId && (
              <button onClick={() => { reportesPdfService.downloadEstadoCuenta(socioId).then(() => toast.success('PDF descargado.')).catch(() => toast.error('Error al descargar PDF.')); }}
                className="btn-pill bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2 px-4 py-2 text-sm">
                <Download size={18} />Descargar PDF
              </button>
            )}
          </div>
          {dataCuenta && !loading && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card title="Total Aportes" value={`S/ ${Number(dataCuenta.resumen?.total_aportes || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-green-600" />
                <Card title="Saldo Préstamos" value={`S/ ${Number(dataCuenta.resumen?.saldo_pendiente_prestamos || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color="text-red-600" />
                <Card title="Saldo Disponible" value={`S/ ${Number(dataCuenta.resumen?.saldo_disponible || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`} color={dataCuenta.resumen?.saldo_disponible >= 0 ? 'text-green-600' : 'text-red-600'} />
              </div>
              {dataCuenta.aportes?.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="text-lg font-semibold mb-4">Aportes</h3>
                  <table className="table-soft w-full text-sm">
                    <thead><tr className="border-b"><th className="text-left py-2">Período</th><th className="text-right">Monto</th><th className="text-center">Estado</th><th className="text-left">Fecha</th></tr></thead>
                    <tbody>
                      {dataCuenta.aportes.map((a, i) => (
                        <tr key={i} className="border-b"><td className="py-2">{a.periodo}</td>
                          <td className="text-right font-semibold">S/ {Number(a.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                          <td className="text-center"><span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">PAGADO</span></td>
                          <td>{a.Fecha_pago ? new Date(a.Fecha_pago).toLocaleDateString('es-PE') : '-'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {dataCuenta.prestamos?.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="text-lg font-semibold mb-4">Préstamos</h3>
                  <table className="table-soft w-full text-sm">
                    <thead><tr className="border-b"><th className="text-left py-2">N°</th><th className="text-right">Monto</th><th className="text-right">Cuota</th><th className="text-right">Saldo</th><th className="text-center">Estado</th></tr></thead>
                    <tbody>
                      {dataCuenta.prestamos.map((p, i) => (
                        <tr key={i} className="border-b"><td className="py-2">{p.Numero}</td>
                          <td className="text-right">S/ {Number(p.Monto).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                          <td className="text-right">S/ {Number(p.Monto / p.numero_cuotas).toFixed(2)}</td>
                          <td className="text-right font-semibold text-red-600">S/ {Number(p.saldo_pendiente).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                          <td className="text-center"><span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">{p.Estado}</span></td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default ReportesPage;