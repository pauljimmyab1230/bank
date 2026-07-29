const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const configuracionController = require('../controllers/configuracionController');

router.get('/', auth, configuracionController.getAll);
router.put('/', auth, checkRole('ADMINISTRADOR'), configuracionController.update);

module.exports = router;
