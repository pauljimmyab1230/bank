const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const pdfReportesController = require('../controllers/pdfReportesController');

router.get('/financiero', auth, pdfReportesController.resumenFinanciero);
router.get('/aportes', auth, pdfReportesController.aportesPorMes);
router.get('/prestamos', auth, pdfReportesController.prestamosConSaldo);
router.get('/estado-cuenta', auth, pdfReportesController.estadoCuenta);
router.get('/lista-socios', auth, pdfReportesController.listaSocios);
router.get('/ficha-socio', auth, pdfReportesController.fichaSocio);
router.get('/comprobante-aporte', auth, pdfReportesController.comprobanteAporte);
router.get('/comprobante-pago', auth, pdfReportesController.comprobantePago);
router.post('/generar', auth, pdfReportesController.generarGenerico);

module.exports = router;
