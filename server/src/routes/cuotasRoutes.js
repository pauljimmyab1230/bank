const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const cuotasController = require('../controllers/cuotasController');

router.get('/notificaciones', auth, cuotasController.getNotificaciones);
router.get('/por-vencer', auth, cuotasController.getPorVencer);
router.get('/prestamo/:prestamoId', auth, cuotasController.getByPrestamo);
router.get('/', auth, cuotasController.getAll);
router.get('/:id', auth, cuotasController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'TESORERO'), cuotasController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'TESORERO'), cuotasController.update);

module.exports = router;
