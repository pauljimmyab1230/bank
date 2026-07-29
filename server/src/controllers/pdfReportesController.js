const pdfReportes = require('../models/PdfReporte');

const pdfReportesController = {
  async resumenFinanciero(req, res, next) {
    try {
      const pdf = await pdfReportes.generateResumenFinanciero();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte-financiero.pdf"');
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  },

  async aportesPorMes(req, res, next) {
    try {
      const { mes } = req.query;
      const pdf = await pdfReportes.generateAportesPorMes(mes || null);
      const filename = mes ? `aportes-${mes}.pdf` : 'aportes-todos.pdf';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  },

  async prestamosConSaldo(req, res, next) {
    try {
      const pdf = await pdfReportes.generatePrestamosConSaldo();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="prestamos-saldo.pdf"');
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  },

  async estadoCuenta(req, res, next) {
    try {
      const socioId = req.query.miembroId || req.query.miembro_id;
      if (!socioId) return res.status(400).json({ error: 'El parametro miembroId es requerido' });
      const pdf = await pdfReportes.generateEstadoCuenta(socioId);
      if (!pdf) return res.status(404).json({ error: 'Socio no encontrado' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="estado-cuenta-${socioId}.pdf"`);
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  },

  async listaSocios(req, res, next) {
    try {
      const { search, estado } = req.query;
      const pdf = await pdfReportes.generateListaSocios({ search, estado });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="lista-socios.pdf"');
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  },

  async fichaSocio(req, res, next) {
    try {
      const socioId = req.query.miembroId || req.query.miembro_id;
      if (!socioId) return res.status(400).json({ error: 'El parametro miembroId es requerido' });
      const pdf = await pdfReportes.generateFichaSocio(socioId);
      if (!pdf) return res.status(404).json({ error: 'Socio no encontrado' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="ficha-socio-${socioId}.pdf"`);
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  },

  async comprobanteAporte(req, res, next) {
    try {
      const aporteId = req.query.aporteId || req.query.aporte_id;
      if (!aporteId) return res.status(400).json({ error: 'El parametro aporteId es requerido' });
      const Aporte = require('../models/Aporte');
      const aporte = await Aporte.findById(aporteId);
      if (!aporte) return res.status(404).json({ error: 'Aporte no encontrado' });
      const pdf = await pdfReportes.generateComprobanteAporte(aporte);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="comprobante-${aporteId}.pdf"`);
      res.send(Buffer.from(pdf));
    } catch (error) {
      next(error);
    }
  },

  async comprobantePago(req, res, next) {
    try {
      const pagoId = req.query.pagoId || req.query.pago_id;
      if (!pagoId) return res.status(400).json({ error: 'El parametro pagoId es requerido' });
      const Pago = require('../models/Pago');
      const pago = await Pago.findById(pagoId);
      if (!pago) return res.status(404).json({ error: 'Pago no encontrado' });
      const pdf = await pdfReportes.generateComprobantePago(pago);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="comprobante-pago-${pagoId}.pdf"`);
      res.send(Buffer.from(pdf));
    } catch (error) {
      next(error);
    }
  },

  async generarGenerico(req, res, next) {
    try {
      const { title, headers, rows, filename } = req.body;
      if (!title || !headers || !rows) {
        return res.status(400).json({ error: 'title, headers y rows son requeridos.' });
      }
      const pdf = await pdfReportes.generateGenericReport(title, headers, rows);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename || 'reporte'}.pdf"`);
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = pdfReportesController;
