const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const usuariosController = require('../controllers/usuariosController');

router.get('/', auth, checkRole('ADMINISTRADOR'), usuariosController.getAll);
router.get('/:id', auth, checkRole('ADMINISTRADOR'), usuariosController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR'), usuariosController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR'), usuariosController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), usuariosController.delete);

module.exports = router;
