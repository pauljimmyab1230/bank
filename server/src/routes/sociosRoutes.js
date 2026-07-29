const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const { auth, checkRole } = require('../middleware/auth');
const sociosController = require('../controllers/sociosController');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Datos inválidos.', details: errors.array().map(e => e.msg) });
  }
  next();
};

const socioValidation = [
  body('Dni').notEmpty().withMessage('DNI es requerido.').isLength({ min: 8, max: 8 }).withMessage('DNI debe tener 8 caracteres.'),
  body('Nombres').notEmpty().withMessage('Nombres son requeridos.').isLength({ max: 100 }),
  body('Apellido_paterno').notEmpty().withMessage('Apellido paterno es requerido.').isLength({ max: 50 }),
];

router.get('/estadisticas', auth, sociosController.getEstadisticas);
router.get('/', auth, sociosController.getAll);
router.get('/:id', auth, sociosController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), socioValidation, handleValidation, sociosController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), sociosController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), sociosController.delete);

module.exports = router;
