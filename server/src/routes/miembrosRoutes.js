const express = require('express');
const router = express.Router();
const miembrosController = require('../controllers/miembrosController');
const { auth, checkRole } = require('../middleware/auth');

router.get('/estadisticas', auth, miembrosController.getEstadisticas);
router.get('/', auth, miembrosController.getAll);
router.get('/:id', auth, miembrosController.getById);
router.post('/', auth, checkRole('super_admin', 'admin'), miembrosController.create);
router.put('/:id', auth, checkRole('super_admin', 'admin'), miembrosController.update);
router.delete('/:id', auth, checkRole('super_admin', 'admin'), miembrosController.delete);

module.exports = router;
