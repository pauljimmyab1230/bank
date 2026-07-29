const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const movimientosController = require('../controllers/movimientosController');

router.get('/saldo', auth, movimientosController.getSaldoActual);
router.get('/resumen', auth, movimientosController.getResumen);
router.get('/historial-mensual', auth, movimientosController.getHistorialMensual);
router.get('/', auth, movimientosController.getAll);
router.get('/:id', auth, movimientosController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'TESORERO'), movimientosController.create);

module.exports = router;
