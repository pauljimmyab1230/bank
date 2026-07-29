const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const actasController = require('../controllers/actasController');

router.get('/', auth, actasController.getAll);
router.get('/:id', auth, actasController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), actasController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), actasController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), actasController.anular);
router.put('/:id/estado', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), actasController.updateEstado);

module.exports = router;
