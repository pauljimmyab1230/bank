import { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { motion } from 'framer-motion';
import movimientosService from '../services/movimientosService';
import prestamosService from '../services/prestamosService';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.35 } }),
};

const MONTH_LABELS_ES = {
  '01': 'Ene', '02': 'Feb', '03': 'Mar', '04': 'Abr', '05': 'May', '06': 'Jun',
  '07': 'Jul', '08': 'Ago', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dic',
};

const DashboardCharts = () => {
  const [historial, setHistorial] = useState([]);
  const [prestamosStats, setPrestamosStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [hist, prest] = await Promise.allSettled([
          movimientosService.getHistorialMensual(12),
          prestamosService.getEstadisticas(),
        ]);
        if (hist.status === 'fulfilled') setHistorial(hist.value);
        if (prest.status === 'fulfilled') setPrestamosStats(prest.value);
      } catch (e) {
        console.error('Charts load error:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="glass-card p-5 h-64 animate-pulse">
            <div className="h-3 bg-gray-200 dark:bg-surface-600 rounded w-32 mb-4" />
            <div className="h-40 bg-gray-200 dark:bg-surface-600 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const labels = historial.map(h => {
    const [y, m] = h.mes.split('-');
    return `${MONTH_LABELS_ES[m]} ${y.slice(2)}`;
  });

  const lineData = {
    labels,
    datasets: [
      {
        label: 'Ingresos',
        data: historial.map(h => h.ingresos),
        borderColor: '#16a34a',
        backgroundColor: 'rgba(22, 163, 74, 0.08)',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2,
      },
      {
        label: 'Egresos',
        data: historial.map(h => h.egresos),
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.08)',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: true, position: 'top', labels: { boxWidth: 12, padding: 16, usePointStyle: true, font: { size: 11 } } },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleFont: { size: 12 },
        bodyFont: { size: 11 },
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: S/ ${ctx.parsed.y.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 }, maxRotation: 45 } },
      y: {
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: {
          font: { size: 10 },
          callback: (v) => `S/ ${v.toLocaleString()}`,
        },
      },
    },
  };

  const barData = {
    labels,
    datasets: [
      {
        label: 'Aportes',
        data: historial.map(h => h.aportes),
        backgroundColor: 'rgba(22, 163, 74, 0.75)',
        borderColor: '#16a34a',
        borderWidth: 1,
        borderRadius: 4,
        barPercentage: 0.6,
      },
      {
        label: 'Pagos de Préstamos',
        data: historial.map(h => h.pagos),
        backgroundColor: 'rgba(59, 130, 246, 0.75)',
        borderColor: '#3b82f6',
        borderWidth: 1,
        borderRadius: 4,
        barPercentage: 0.6,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: true, position: 'top', labels: { boxWidth: 12, padding: 16, usePointStyle: true, font: { size: 11 } } },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleFont: { size: 12 },
        bodyFont: { size: 11 },
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: S/ ${ctx.parsed.y.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 }, maxRotation: 45 } },
      y: {
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: {
          font: { size: 10 },
          callback: (v) => `S/ ${v.toLocaleString()}`,
        },
      },
    },
  };

  const prestamoLabels = ['Aprobados', 'Desembolsados', 'Pagados'];
  const prestamoValues = prestamosStats
    ? [prestamosStats.aprobados || 0, prestamosStats.desembolsados || 0, prestamosStats.pagados || 0]
    : [0, 0, 0];
  const hasPrestamoData = prestamoValues.some(v => v > 0);

  const doughnutData = {
    labels: prestamoLabels,
    datasets: [
      {
        data: hasPrestamoData ? prestamoValues : [1],
        backgroundColor: hasPrestamoData
          ? ['rgba(234, 179, 8, 0.8)', 'rgba(22, 163, 74, 0.8)', 'rgba(59, 130, 246, 0.8)']
          : ['rgba(203, 213, 225, 0.3)'],
        borderColor: hasPrestamoData
          ? ['#eab308', '#16a34a', '#3b82f6']
          : ['rgba(203, 213, 225, 0.3)'],
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: { display: true, position: 'bottom', labels: { boxWidth: 10, padding: 12, usePointStyle: true, font: { size: 11 } } },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleFont: { size: 12 },
        bodyFont: { size: 11 },
        padding: 10,
        cornerRadius: 8,
      },
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <motion.div custom={0} initial="hidden" animate="visible" variants={fadeUp} className="lg:col-span-2">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Ingresos vs Egresos Mensuales</h3>
            <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-md font-medium">Últimos 12 meses</span>
          </div>
          <div className="h-56">
            {historial.length > 0 ? (
              <Line data={lineData} options={lineOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-gray-400 dark:text-surface-500">Sin datos disponibles</div>
            )}
          </div>
        </div>
      </motion.div>

      <motion.div custom={1} initial="hidden" animate="visible" variants={fadeUp}>
        <div className="glass-card p-5 h-full">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Estado de Préstamos</h3>
            <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-md font-medium">Actual</span>
          </div>
          <div className="h-52 flex items-center justify-center">
            {hasPrestamoData ? (
              <Doughnut data={doughnutData} options={doughnutOptions} />
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-400 dark:text-surface-500">Sin préstamos registrados</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <motion.div custom={2} initial="hidden" animate="visible" variants={fadeUp} className="lg:col-span-3">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-surface-100">Aportes y Pagos Mensuales</h3>
            <span className="text-[11px] text-gray-500 dark:text-surface-400 bg-gray-100 dark:bg-surface-700 px-2 py-0.5 rounded-md font-medium">Últimos 12 meses</span>
          </div>
          <div className="h-52">
            {historial.length > 0 ? (
              <Bar data={barData} options={barOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-gray-400 dark:text-surface-500">Sin datos disponibles</div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default DashboardCharts;
