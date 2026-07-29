const puppeteer = require('puppeteer-core');
const Reporte = require('./Reporte');
const Configuracion = require('./Configuracion');
const fs = require('fs');

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  process.env.CHROME_PATH || '',
];

function findChrome() {
  for (const p of CHROME_PATHS) {
    if (p && fs.existsSync(p)) return p;
  }
  throw new Error('Navegador no encontrado. Instale Chrome o Edge, o defina CHROME_PATH en .env');
}

async function getConfig() {
  try {
    const config = await Configuracion.getAll();
    return {
      nombre: config?.Nombre_banquito || 'Fondos Rotatorios',
      ruc: config?.RUC || '',
      direccion: config?.Direccion || '',
      telefono: config?.Telefono || '',
      correo: config?.Correo || '',
      logo: config?.Logo || '',
      moneda: config?.Moneda || 'S/',
    };
  } catch {
    return { nombre: 'Fondos Rotatorios', ruc: '', direccion: '', telefono: '', correo: '', logo: '', moneda: 'S/' };
  }
}

function getBaseStyles(primaryColor = '#16a34a') {
  const pc = primaryColor;
  return `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #2c3e50; background: #fff; }
    .header { display: flex; align-items: center; justify-content: space-between; padding: 20px 30px; border-bottom: 3px solid ${pc}; }
    .header-left { display: flex; align-items: center; gap: 15px; }
    .logo { width: 50px; height: 50px; background: ${pc}; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 20px; font-weight: 800; overflow: hidden; }
    .logo img { width: 100%; height: 100%; object-fit: cover; }
    .org-name { font-size: 22px; font-weight: 700; color: ${pc}; }
    .org-sub { font-size: 11px; color: #7f8c8d; margin-top: 2px; }
    .org-details { font-size: 10px; color: #95a5a6; margin-top: 1px; }
    .header-right { text-align: right; font-size: 11px; color: #7f8c8d; }
    .report-title { padding: 15px 30px; background: #f8f9fa; border-bottom: 1px solid #e9ecef; }
    .report-title h2 { font-size: 18px; color: ${pc}; margin-bottom: 3px; }
    .report-title p { font-size: 12px; color: #7f8c8d; }
    .header { display: flex; align-items: center; justify-content: space-between; padding: 20px 30px; border-bottom: 3px solid ${pc}; }
    .header-left { display: flex; align-items: center; gap: 15px; }
    .logo { width: 50px; height: 50px; background: ${pc}; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 20px; font-weight: 800; overflow: hidden; }
    .logo img { width: 100%; height: 100%; object-fit: cover; }
    .org-name { font-size: 22px; font-weight: 700; color: ${pc}; }
    .org-sub { font-size: 11px; color: #7f8c8d; margin-top: 2px; }
    .org-details { font-size: 10px; color: #95a5a6; margin-top: 1px; }
    .header-right { text-align: right; font-size: 11px; color: #7f8c8d; }
    .report-title { padding: 15px 30px; background: #f8f9fa; border-bottom: 1px solid #e9ecef; }
    .report-title h2 { font-size: 18px; color: ${pc}; margin-bottom: 3px; }
    .report-title p { font-size: 12px; color: #7f8c8d; }
    .content { padding: 20px 30px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .stat-card { background: #f8f9fa; border-radius: 8px; padding: 15px; border-left: 4px solid ${pc}; }
    .stat-card.green { border-left-color: #27ae60; }
    .stat-card.red { border-left-color: #e74c3c; }
    .stat-card.blue { border-left-color: #2980b9; }
    .stat-card.yellow { border-left-color: #f39c12; }
    .stat-label { font-size: 11px; color: #7f8c8d; text-transform: uppercase; letter-spacing: 0.5px; }
    .stat-value { font-size: 20px; font-weight: 700; color: #2c3e50; margin-top: 4px; }
    .stat-card.green .stat-value { color: #27ae60; }
    .stat-card.red .stat-value { color: #e74c3c; }
    .stat-card.blue .stat-value { color: #2980b9; }
    .section-title { font-size: 14px; font-weight: 700; color: ${pc}; margin: 20px 0 10px 0; padding-bottom: 5px; border-bottom: 2px solid #e9ecef; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 12px; }
    thead th { background: ${pc}; color: #fff; padding: 10px 8px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
    thead th:last-child, thead th:nth-child(n+3) { text-align: right; }
    tbody td { padding: 8px; border-bottom: 1px solid #e9ecef; }
    tbody td:last-child, tbody td:nth-child(n+3) { text-align: right; }
    tbody tr:nth-child(even) { background: #f8f9fa; }
    tbody tr:hover { background: #eef2f7; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
    .badge-success { background: #d4edda; color: #155724; }
    .badge-danger { background: #f8d7da; color: #721c24; }
    .badge-warning { background: #fff3cd; color: #856404; }
    .badge-info { background: #d1ecf1; color: #0c5460; }
    .footer { position: fixed; bottom: 0; left: 0; right: 0; padding: 8px 30px; border-top: 1px solid #e9ecef; font-size: 9px; color: #95a5a6; text-align: center; background: #fff; display: flex; justify-content: space-between; }
    .footer-left { text-align: left; }
    .footer-right { text-align: right; }
    .info-box { background: #f8f9fa; border-radius: 8px; padding: 15px 20px; margin-bottom: 15px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .info-item { font-size: 12px; }
    .info-item .label { color: #7f8c8d; font-size: 10px; text-transform: uppercase; }
    .info-item .value { font-weight: 600; color: #2c3e50; margin-top: 2px; }
  `;
}

function getHeaderTemplate(config, title, subtitle) {
  const now = new Date().toLocaleDateString('es-PE', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  const logoHtml = config.logo
    ? `<div style="width:64px;height:64px;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.10);flex-shrink:0;"><img src="${config.logo}" style="width:100%;height:100%;object-fit:cover;" /></div>`
    : `<div style="width:64px;height:64px;border-radius:16px;background:#2563EB;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:700;flex-shrink:0;box-shadow:0 2px 8px rgba(37,99,235,0.25);letter-spacing:1px;">${config.nombre.substring(0, 2).toUpperCase()}</div>`;
  const detailParts = [];
  if (config.direccion) detailParts.push(config.direccion);
  if (config.ruc) detailParts.push(`RUC: ${config.ruc}`);
  if (config.telefono) detailParts.push(`Tel: ${config.telefono}`);
  const detailsHtml = detailParts.length > 0
    ? detailParts.map(d => `<div style="font-size:10px;color:#94a3b8;line-height:1.5;">${d}</div>`).join('')
    : '';
  const subtitleText = subtitle || `Generado: ${now}`;
  return `
    <div style="width:100%;padding:24px 36px 0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div style="display:flex;gap:18px;align-items:flex-start;">
          ${logoHtml}
          <div style="padding-top:2px;">
            <div style="font-size:20px;font-weight:700;color:#1e293b;line-height:1.25;">${config.nombre}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:3px;letter-spacing:0.3px;">Sistema de Gestion de Fondos</div>
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:0;">
              ${detailsHtml}
            </div>
          </div>
        </div>
        <div style="text-align:right;padding-top:2px;">
          <div style="display:inline-block;background:#eff6ff;color:#2563EB;font-size:9px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:4px 12px;border-radius:6px;">REPORTE</div>
          <div style="font-size:20px;font-weight:700;color:#1e293b;margin-top:10px;line-height:1.25;">${title}</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:4px;">${subtitleText}</div>
        </div>
      </div>
      <div style="margin-top:20px;height:4px;border-radius:2px;background:linear-gradient(90deg, #2563EB 0%, #14b8a6 100%);"></div>
    </div>
  `;
}

function getFooterTemplate(config) {
  const parts = [];
  if (config.nombre) parts.push(config.nombre);
  if (config.ruc) parts.push(`RUC: ${config.ruc}`);
  if (config.direccion) parts.push(config.direccion);
  return `
    <div style="width:100%;padding:0 36px;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
      <div style="height:1px;background:#e2e8f0;margin-bottom:8px;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:9px;color:#94a3b8;">
        <div>Pagina <span class="pageNumber"></span> de <span class="totalPages"></span></div>
        <div>${parts.join('  ·  ')}</div>
      </div>
    </div>
  `;
}

function formatMoney(amount) {
  return `S/ ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(date) {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('es-PE', { year: 'numeric', month: 'long', day: 'numeric' });
}

async function generatePdf(html, headerTemplate, footerTemplate) {
  let browser;
  try {
    const chromePath = findChrome();
    browser = await puppeteer.launch({
      headless: true,
      executablePath: chromePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });

    const pdfOptions = {
      format: 'Letter',
      printBackground: true,
      margin: { top: '110px', bottom: '50px', left: '0', right: '0' },
    };

    if (headerTemplate || footerTemplate) {
      pdfOptions.displayHeaderFooter = true;
      if (headerTemplate) pdfOptions.headerTemplate = headerTemplate;
      if (footerTemplate) pdfOptions.footerTemplate = footerTemplate;
    }

    const pdf = await page.pdf(pdfOptions);
    return Buffer.from(pdf);
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

async function generateResumenFinanciero() {
  const [data, config] = await Promise.all([Reporte.resumenFinanciero(), getConfig()]);
  const styles = getBaseStyles();

  const movimientosRows = (data.movimientos || []).map(m => `
    <tr>
      <td>${formatDate(m.fecha_movimiento)}</td>
      <td>${m.tipo}</td>
      <td>${m.concepto}</td>
      <td>${formatMoney(m.monto)}</td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>${styles}</style></head>
    <body>
      <div class="content">
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Socios Activos</div><div class="stat-value">${data.total_miembros}</div></div>
          <div class="stat-card green"><div class="stat-label">Aportes Recibidos</div><div class="stat-value">${formatMoney(data.aportes.total_recibido)}</div></div>
          <div class="stat-card red"><div class="stat-label">Prestamos Desembolsados</div><div class="stat-value">${formatMoney(data.prestamos.total_desembolsado)}</div></div>
          <div class="stat-card blue"><div class="stat-label">Saldo Disponible</div><div class="stat-value">${formatMoney(data.fondo.disponible)}</div></div>
        </div>
        <div class="info-box">
          <div class="info-item"><div class="label">Reserva Estimada</div><div class="value">${formatMoney(data.fondo.reserva_estimada)}</div></div>
          <div class="info-item"><div class="label">Patrimonio Neto</div><div class="value">${formatMoney(data.fondo.patrimonio)}</div></div>
          <div class="info-item"><div class="label">Total Pagos Recibidos</div><div class="value">${formatMoney(data.pagos.total_recibido)}</div></div>
        </div>
        ${data.movimientos.length > 0 ? `
          <h3 class="section-title">Ultimos Movimientos</h3>
          <table>
            <thead><tr><th>Fecha</th><th>Tipo</th><th>Concepto</th><th>Monto</th></tr></thead>
            <tbody>${movimientosRows}</tbody>
          </table>
        ` : ''}
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'Reporte Resumen Financiero', 'Resumen general del estado del fondo rotatorio'), getFooterTemplate(config));
}

async function generateAportesPorMes(mes) {
  const [data, config] = await Promise.all([Reporte.resumenAportes(mes), getConfig()]);
  const styles = getBaseStyles();

  const rows = data.detalle.map((d, i) => `
    <tr>
      <td>${d.Codigo}</td>
      <td>${d.Nombres} ${d.Apellido_paterno}</td>
      <td>${formatMoney(d.total_pagado)}</td>
      <td><span class="badge ${d.estado === 'al_dia' ? 'badge-success' : 'badge-danger'}">${d.estado === 'al_dia' ? 'AL DIA' : 'PENDIENTE'}</span></td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>${styles}</style></head>
    <body>
      <div class="content">
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Socios</div><div class="stat-value">${data.total_miembros}</div></div>
          <div class="stat-card green"><div class="stat-label">Recaudado</div><div class="stat-value">${formatMoney(data.total_recaudado)}</div></div>
          <div class="stat-card ${data.porcentaje_cobro >= 80 ? 'green' : 'red'}"><div class="stat-label">% Cobro</div><div class="stat-value">${data.porcentaje_cobro}%</div></div>
          <div class="stat-card red"><div class="stat-label">Morosos</div><div class="stat-value">${data.miembros_morosos}</div></div>
        </div>
        <h3 class="section-title">Detalle por Socio</h3>
        <table>
          <thead><tr><th>Codigo</th><th>Socio</th><th>Total Pagado</th><th>Estado</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'Reporte de Aportes por Mes', `Periodo: ${data.mes_consulta}`), getFooterTemplate(config));
}

async function generatePrestamosConSaldo() {
  const [data, config] = await Promise.all([Reporte.prestamosConSaldo(), getConfig()]);
  const styles = getBaseStyles();

  const prestamosRows = data.prestamos.map(p => `
    <tr>
      <td>${p.Numero}</td>
      <td>${p.Nombres} ${p.Apellido_paterno}</td>
      <td>${formatMoney(p.Monto)}</td>
      <td>${formatMoney(p.saldo_pendiente)}</td>
      <td><span class="badge badge-info">${p.Estado}</span></td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>${styles}</style></head>
    <body>
      <div class="content">
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Prestamos Activos</div><div class="stat-value">${data.total_prestamos_activos}</div></div>
          <div class="stat-card red"><div class="stat-label">Saldo Pendiente</div><div class="stat-value">${formatMoney(data.total_saldo_pendiente)}</div></div>
          <div class="stat-card blue"><div class="stat-label">Total Desembolsado</div><div class="stat-value">${formatMoney(data.total_desembolsado)}</div></div>
        </div>
        <h3 class="section-title">Prestamos Activos con Saldo</h3>
        <table>
          <thead><tr><th>N Prestamo</th><th>Socio</th><th>Monto</th><th>Saldo</th><th>Estado</th></tr></thead>
          <tbody>${prestamosRows}</tbody>
        </table>
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'Reporte de Prestamos con Saldo', 'Prestamos activos y saldo pendiente'), getFooterTemplate(config));
}

async function generateEstadoCuenta(socioId) {
  const [data, config] = await Promise.all([Reporte.estadoCuenta(socioId), getConfig()]);
  if (!data) return null;
  const styles = getBaseStyles();

  const s = data.socio;
  const aportesRows = data.aportes.slice(0, 30).map(a => `
    <tr>
      <td>${a.periodo}</td>
      <td>${formatMoney(a.Monto)}</td>
      <td>${a.Fecha_pago ? formatDate(a.Fecha_pago) : 'N/A'}</td>
    </tr>
  `).join('');

  const prestamosRows = data.prestamos.map(p => `
    <tr>
      <td>${p.Numero}</td>
      <td>${formatMoney(p.Monto)}</td>
      <td>${formatMoney(p.saldo_pendiente)}</td>
      <td><span class="badge badge-info">${p.Estado}</span></td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>${styles}</style></head>
    <body>
      <div class="content">
        <div class="info-box" style="grid-template-columns: repeat(4, 1fr);">
          <div class="info-item"><div class="label">Codigo</div><div class="value">${s.Codigo}</div></div>
          <div class="info-item"><div class="label">DNI</div><div class="value">${s.Dni}</div></div>
          <div class="info-item"><div class="label">Estado</div><div class="value"><span class="badge badge-success">${s.Estado}</span></div></div>
          <div class="info-item"><div class="label">Fecha Ingreso</div><div class="value">${formatDate(s.Fecha_ingreso)}</div></div>
        </div>
        <h3 class="section-title">Resumen Financiero</h3>
        <div class="stats-grid">
          <div class="stat-card green"><div class="stat-label">Total Aportes</div><div class="stat-value">${formatMoney(data.resumen.total_aportes)}</div></div>
          <div class="stat-card"><div class="stat-label">Prestamos Activos</div><div class="stat-value">${data.resumen.prestamos_activos}</div></div>
          <div class="stat-card red"><div class="stat-label">Saldo Pendiente</div><div class="stat-value">${formatMoney(data.resumen.saldo_pendiente_prestamos)}</div></div>
          <div class="stat-card blue"><div class="stat-label">Saldo Disponible</div><div class="stat-value">${formatMoney(data.resumen.saldo_disponible)}</div></div>
        </div>
        ${data.aportes.length > 0 ? `
          <h3 class="section-title">Historial de Aportes</h3>
          <table>
            <thead><tr><th>Periodo</th><th>Monto</th><th>Fecha Pago</th></tr></thead>
            <tbody>${aportesRows}</tbody>
          </table>
        ` : ''}
        ${data.prestamos.length > 0 ? `
          <h3 class="section-title">Prestamos</h3>
          <table>
            <thead><tr><th>N Prestamo</th><th>Monto</th><th>Saldo</th><th>Estado</th></tr></thead>
            <tbody>${prestamosRows}</tbody>
          </table>
        ` : ''}
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'Estado de Cuenta', `Socio: ${s.Nombres} ${s.Apellido_paterno} ${s.Apellido_materno}`), getFooterTemplate(config));
}

async function generateListaSocios(filters = {}) {
  const { pool } = require('../config/database');
  const config = await getConfig();

  let where = 'WHERE 1=1';
  const params = [];

  if (filters.estado) {
    where += ' AND s.Estado = ?';
    params.push(filters.estado);
  }

  if (filters.search) {
    where += ' AND (s.Codigo LIKE ? OR s.Dni LIKE ? OR s.Nombres LIKE ? OR s.Apellido_paterno LIKE ?)';
    const s = `%${filters.search}%`;
    params.push(s, s, s, s);
  }

  const [socios] = await pool.query(
    `SELECT s.idSocio, s.Codigo, s.Nombres, s.Apellido_paterno, s.Apellido_materno, s.Telefono, s.Estado, s.Fecha_ingreso,
            (SELECT COUNT(*) FROM Aporte a WHERE a.Socio_idSocio = s.idSocio) as total_aportes,
            (SELECT COALESCE(SUM(a.Monto), 0) FROM Aporte a WHERE a.Socio_idSocio = s.idSocio) as monto_total_aportes,
            (SELECT COUNT(*) FROM Prestamo p WHERE p.Socio_idSocio = s.idSocio AND p.Estado IN ('DESEMBOLSADO', 'APROBADO')) as prestamos_activos
     FROM Socio s ${where} ORDER BY s.Codigo`,
    params
  );

  const totalAportes = socios.reduce((sum, s) => sum + parseFloat(s.monto_total_aportes), 0);
  const activos = socios.filter(s => s.Estado === 'A').length;
  const inactivos = socios.filter(s => s.Estado !== 'A').length;

  const ESTADO_MAP = { A: 'Activo', I: 'Inactivo', R: 'Retirado', S: 'Suspendido' };

  const subtitleParts = [];
  if (filters.estado) subtitleParts.push(`Estado: ${ESTADO_MAP[filters.estado] || filters.estado}`);
  if (filters.search) subtitleParts.push(`Busqueda: "${filters.search}"`);
  const subtitle = subtitleParts.length > 0 ? subtitleParts.join(' . ') : 'Relacion completa de socios del fondo rotatorio';

  const styles = getBaseStyles();

  const rows = socios.map((s, i) => {
    const estadoLabel = ESTADO_MAP[s.Estado] || s.Estado;
    const badgeClass = s.Estado === 'A' ? 'badge-success' : s.Estado === 'I' ? 'badge-warning' : 'badge-danger';
    return `
    <tr>
      <td style="text-align:center;">${String(i + 1).padStart(2, '0')}</td>
      <td style="font-weight:700;">${s.Codigo || '-'}</td>
      <td style="font-weight:600;">${s.Nombres} ${s.Apellido_paterno} ${s.Apellido_materno || ''}</td>
      <td style="text-align:center;">${s.Telefono || '-'}</td>
      <td style="text-align:center;">${formatDate(s.Fecha_ingreso)}</td>
      <td style="text-align:center; font-weight:600;">${s.total_aportes}</td>
      <td style="text-align:right; font-weight:600;">${formatMoney(s.monto_total_aportes)}</td>
      <td style="text-align:center;">${s.prestamos_activos > 0 ? `<span class="badge badge-warning">${s.prestamos_activos}</span>` : '0'}</td>
      <td style="text-align:center;"><span class="badge ${badgeClass}">${estadoLabel}</span></td>
    </tr>
  `}).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><style>${styles}</style></head>
    <body>
      <div class="content">
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Total Socios</div><div class="stat-value">${socios.length}</div></div>
          <div class="stat-card green"><div class="stat-label">Activos</div><div class="stat-value">${activos}</div></div>
          <div class="stat-card yellow"><div class="stat-label">Aportes Acumulados</div><div class="stat-value">${formatMoney(totalAportes)}</div></div>
          <div class="stat-card red"><div class="stat-label">Inactivos / Otros</div><div class="stat-value">${inactivos}</div></div>
        </div>
        <h3 class="section-title">Detalle de Socios</h3>
        <table>
          <thead>
            <tr>
              <th style="text-align:center;">#</th>
              <th>Codigo</th>
              <th>Nombre Completo</th>
              <th style="text-align:center;">Telefono</th>
              <th style="text-align:center;">F. Ingreso</th>
              <th style="text-align:center;">Aportes</th>
              <th>Monto Total</th>
              <th style="text-align:center;">Prest.</th>
              <th style="text-align:center;">Estado</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'Lista de Socios', subtitle), getFooterTemplate(config));
}

async function generateFichaSocio(socioId) {
  const [data, config] = await Promise.all([Reporte.estadoCuenta(socioId), getConfig()]);
  if (!data) return null;
  const styles = getBaseStyles();
  const s = data.socio;

  const initials = `${s.Nombres.charAt(0)}${s.Apellido_paterno.charAt(0)}`;

  const aportesRows = data.aportes.slice(0, 24).map(a => `
    <tr>
      <td>${a.periodo}</td>
      <td>${formatMoney(a.Monto)}</td>
      <td>${a.Fecha_pago ? formatDate(a.Fecha_pago) : 'N/A'}</td>
    </tr>
  `).join('');

  const prestamosRows = data.prestamos.map(p => `
    <tr>
      <td>${p.Numero}</td>
      <td>${formatMoney(p.Monto)}</td>
      <td>${formatMoney(p.saldo_pendiente)}</td>
      <td><span class="badge badge-info">${p.Estado}</span></td>
      <td>${p.numero_cuotas}</td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>${styles}
      .profile-header { display: flex; align-items: center; gap: 20px; padding: 20px; background: linear-gradient(135deg, #16a34a 0%, #22c55e 100%); color: #fff; border-radius: 10px; margin-bottom: 20px; }
      .profile-avatar { width: 70px; height: 70px; background: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 700; }
      .profile-info h2 { font-size: 22px; margin-bottom: 4px; }
      .profile-info p { font-size: 12px; opacity: 0.85; }
      .detail-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px; }
      .detail-item { background: #f8f9fa; border-radius: 8px; padding: 12px; }
      .detail-item .label { font-size: 10px; color: #7f8c8d; text-transform: uppercase; letter-spacing: 0.5px; }
      .detail-item .value { font-size: 14px; font-weight: 600; color: #2c3e50; margin-top: 3px; }
    </style></head>
    <body>
      <div class="content">
        <div class="profile-header">
          <div class="profile-avatar">${initials}</div>
          <div class="profile-info">
            <h2>${s.Nombres} ${s.Apellido_paterno} ${s.Apellido_materno}</h2>
            <p>${s.Codigo} | DNI: ${s.Dni}</p>
          </div>
        </div>
        <div class="detail-grid">
          <div class="detail-item"><div class="label">DNI</div><div class="value">${s.Dni}</div></div>
          <div class="detail-item"><div class="label">Telefono</div><div class="value">${s.Telefono || 'N/A'}</div></div>
          <div class="detail-item"><div class="label">Direccion</div><div class="value">${s.Direccion || 'N/A'}</div></div>
          <div class="detail-item"><div class="label">Fecha Ingreso</div><div class="value">${formatDate(s.Fecha_ingreso)}</div></div>
        </div>
        <div class="stats-grid">
          <div class="stat-card green"><div class="stat-label">Total Aportes</div><div class="stat-value">${formatMoney(data.resumen.total_aportes)}</div></div>
          <div class="stat-card"><div class="stat-label">Prestamos Activos</div><div class="stat-value">${data.resumen.prestamos_activos}</div></div>
          <div class="stat-card red"><div class="stat-label">Saldo Pendiente</div><div class="stat-value">${formatMoney(data.resumen.saldo_pendiente_prestamos)}</div></div>
          <div class="stat-card blue"><div class="stat-label">Saldo Disponible</div><div class="stat-value">${formatMoney(data.resumen.saldo_disponible)}</div></div>
        </div>
        ${data.aportes.length > 0 ? `
          <h3 class="section-title">Historial de Aportes (${data.aportes.length} registros)</h3>
          <table>
            <thead><tr><th>Periodo</th><th>Monto</th><th>Fecha Pago</th></tr></thead>
            <tbody>${aportesRows}</tbody>
          </table>
        ` : ''}
        ${data.prestamos.length > 0 ? `
          <h3 class="section-title">Prestamos</h3>
          <table>
            <thead><tr><th>N Prestamo</th><th>Monto</th><th>Saldo</th><th>Estado</th><th>Cuotas</th></tr></thead>
            <tbody>${prestamosRows}</tbody>
          </table>
        ` : ''}
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'Ficha del Socio', 'Informacion completa del socio'), getFooterTemplate(config));
}

async function generateComprobanteAporte(aporte) {
  const config = await getConfig();
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8">
    <style>
      ${getBaseStyles()}
      .comprobante { max-width: 600px; margin: 30px auto; padding: 30px; border: 2px solid #16a34a; border-radius: 12px; }
      .comprobante-title { text-align: center; font-size: 20px; font-weight: 700; color: #16a34a; text-transform: uppercase; letter-spacing: 2px; margin: 15px 0 5px; }
      .comprobante-subtitle { text-align: center; font-size: 12px; color: #7f8c8d; margin-bottom: 20px; }
      .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #e9ecef; font-size: 13px; }
      .detail-label { color: #7f8c8d; font-weight: 500; }
      .detail-value { font-weight: 600; color: #2c3e50; }
      .amount-box { background: #16a34a; color: #fff; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
      .amount-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; opacity: 0.8; }
      .amount-value { font-size: 32px; font-weight: 800; margin-top: 5px; }
      .signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 20px; }
      .sig-block { text-align: center; width: 40%; }
      .sig-line { border-top: 1px solid #2c3e50; margin-top: 50px; padding-top: 5px; font-size: 11px; color: #7f8c8d; }
    </style>
    </head>
    <body>
      <div class="comprobante">
        <div class="comprobante-title">Comprobante de Aporte</div>
        <div class="comprobante-subtitle">${config.nombre} - Sistema de Gestion</div>
        <div class="amount-box">
          <div class="amount-label">Monto del Aporte</div>
          <div class="amount-value">${formatMoney(aporte.Monto)}</div>
        </div>
        <div class="detail-row"><span class="detail-label">Socio</span><span class="detail-value">${aporte.socio_nombres} ${aporte.socio_apellido_paterno}</span></div>
        <div class="detail-row"><span class="detail-label">Periodo</span><span class="detail-value">${aporte.periodo}</span></div>
        <div class="detail-row"><span class="detail-label">Fecha de Pago</span><span class="detail-value">${formatDate(aporte.Fecha_pago)}</span></div>
        <div class="detail-row"><span class="detail-label">Metodo de Pago</span><span class="detail-value">${aporte.Metodo_pago || 'Efectivo'}</div>
        <div class="signatures">
          <div class="sig-block"><div class="sig-line">Firma del Socio</div></div>
          <div class="sig-block"><div class="sig-line">Firma del Tesorero</div></div>
        </div>
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'COMPROBANTE DE APORTE', 'Comprobante de pago registrado en el sistema'), getFooterTemplate(config));
}

async function generateComprobantePago(pago) {
  const [config] = await Promise.all([getConfig()]);
  const socioNombre = `${pago.socio_nombres || ''} ${pago.socio_apellido_paterno || ''} ${pago.socio_apellido_materno || ''}`.trim();
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8">
    <style>
      ${getBaseStyles()}
      .comprobante { max-width: 600px; margin: 30px auto; padding: 30px; border: 2px solid #16a34a; border-radius: 12px; }
      .comprobante-title { text-align: center; font-size: 20px; font-weight: 700; color: #16a34a; text-transform: uppercase; letter-spacing: 2px; margin: 15px 0 5px; }
      .comprobante-subtitle { text-align: center; font-size: 12px; color: #7f8c8d; margin-bottom: 20px; }
      .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #e9ecef; font-size: 13px; }
      .detail-label { color: #7f8c8d; font-weight: 500; }
      .detail-value { font-weight: 600; color: #2c3e50; }
      .amount-box { background: #16a34a; color: #fff; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
      .amount-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; opacity: 0.8; }
      .amount-value { font-size: 32px; font-weight: 800; margin-top: 5px; }
      .section-title { font-size: 12px; font-weight: 700; color: #16a34a; text-transform: uppercase; letter-spacing: 1px; margin: 20px 0 8px; padding-bottom: 5px; border-bottom: 2px solid #16a34a; }
      .signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 20px; }
      .sig-block { text-align: center; width: 40%; }
      .sig-line { border-top: 1px solid #2c3e50; margin-top: 50px; padding-top: 5px; font-size: 11px; color: #7f8c8d; }
    </style>
    </head>
    <body>
      <div class="comprobante">
        <div class="comprobante-title">Comprobante de Pago</div>
        <div class="comprobante-subtitle">${config.nombre} - Sistema de Gestion</div>
        <div class="amount-box">
          <div class="amount-label">Monto Pagado</div>
          <div class="amount-value">${formatMoney(pago.Monto)}</div>
        </div>
        <div class="detail-row"><span class="detail-label">Recibo N°</span><span class="detail-value">${pago.numero_recibo || 'N/A'}</span></div>
        <div class="detail-row"><span class="detail-label">Socio</span><span class="detail-value">${socioNombre}</span></div>
        <div class="detail-row"><span class="detail-label">Codigo Socio</span><span class="detail-value">${pago.socio_codigo || '-'}</span></div>
        <div class="detail-row"><span class="detail-label">DNI</span><span class="detail-value">${pago.socio_dni || '-'}</span></div>

        <div class="section-title">Detalle del Prestamo</div>
        <div class="detail-row"><span class="detail-label">Prestamo N°</span><span class="detail-value">${pago.Prestamo_Numero || '-'}</span></div>
        <div class="detail-row"><span class="detail-label">Monto del Prestamo</span><span class="detail-value">${formatMoney(pago.Prestamo_Monto)}</span></div>
        <div class="detail-row"><span class="detail-label">Cuota N°</span><span class="detail-value">${pago.Numero_cuota || '-'}</span></div>
        <div class="detail-row"><span class="detail-label">Total Cuota</span><span class="detail-value">${formatMoney(pago.Cuota_Total)}</span></div>
        <div class="detail-row"><span class="detail-label">Estado Cuota</span><span class="detail-value">${pago.Cuota_Estado || '-'}</span></div>

        <div class="section-title">Informacion del Pago</div>
        <div class="detail-row"><span class="detail-label">Fecha de Pago</span><span class="detail-value">${formatDate(pago.Fecha_pago)}</span></div>
        <div class="detail-row"><span class="detail-label">Metodo de Pago</span><span class="detail-value">${pago.Metodo_pago || 'Efectivo'}</span></div>
        ${pago.numero_operacion ? `<div class="detail-row"><span class="detail-label">N° Operacion</span><span class="detail-value">${pago.numero_operacion}</span></div>` : ''}
        ${pago.Numero_comprobante ? `<div class="detail-row"><span class="detail-label">N° Comprobante</span><span class="detail-value">${pago.Numero_comprobante}</span></div>` : ''}

        <div class="signatures">
          <div class="sig-block"><div class="sig-line">Firma del Socio</div></div>
          <div class="sig-block"><div class="sig-line">Firma del Tesorero</div></div>
        </div>
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, 'COMPROBANTE DE PAGO', 'Comprobante de pago de cuota de prestamo'), getFooterTemplate(config));
}

async function generateGenericReport(title, headers, rows) {
  const config = await getConfig();
  const styles = getBaseStyles();

  const headerCells = headers.map(h => `<th>${h}</th>`).join('');
  const bodyRows = rows.map(row => {
    const cells = row.map(c => `<td>${c ?? ''}</td>`).join('');
    return `<tr>${cells}</tr>`;
  }).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><style>${styles}</style></head>
    <body>
      <div class="content">
        <table>
          <thead><tr>${headerCells}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    </body>
    </html>
  `;
  return generatePdf(html, getHeaderTemplate(config, title, ''), getFooterTemplate(config));
}

module.exports = {
  generateResumenFinanciero,
  generateAportesPorMes,
  generatePrestamosConSaldo,
  generateEstadoCuenta,
  generateListaSocios,
  generateFichaSocio,
  generateComprobanteAporte,
  generateComprobantePago,
  generateGenericReport
};
