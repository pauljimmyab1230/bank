const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const reunionesController = require('../controllers/reunionesController');

router.get('/proxima', auth, reunionesController.getProxima);
router.get('/', auth, reunionesController.getAll);
router.get('/:id', auth, reunionesController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), reunionesController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), reunionesController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), reunionesController.cancelar);
router.put('/:id/estado', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), reunionesController.updateEstado);

module.exports = router;
