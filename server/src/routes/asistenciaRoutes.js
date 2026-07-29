const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const asistenciaController = require('../controllers/asistenciaController');

router.get('/reunion/:reunionId', auth, asistenciaController.getAll);
router.get('/estadisticas/:reunionId', auth, asistenciaController.getEstadisticas);
router.get('/:id', auth, asistenciaController.getById);
router.post('/reunion/:reunionId', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), asistenciaController.create);
router.post('/reunion/:reunionId/bulk', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), asistenciaController.bulkCreate);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE', 'SECRETARIO'), asistenciaController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), asistenciaController.delete);

module.exports = router;
