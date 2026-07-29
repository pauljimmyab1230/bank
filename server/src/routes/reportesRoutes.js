const express = require('express');
const router = express.Router();
const reportesController = require('../controllers/reportesController');
const { auth } = require('../middleware/auth');

router.get('/aportes', auth, reportesController.resumenAportes);
router.get('/estado-cuenta', auth, reportesController.estadoCuenta);
router.get('/prestamos', auth, reportesController.prestamosConSaldo);
router.get('/financiero', auth, reportesController.resumenFinanciero);

module.exports = router;
