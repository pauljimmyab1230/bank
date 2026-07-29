const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth, checkRole } = require('../middleware/auth');
const gastosController = require('../controllers/gastosController');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Datos inválidos.', details: errors.array().map(e => e.msg) });
  }
  next();
};

const gastoValidation = [
  body('Concepto').notEmpty().withMessage('Concepto es requerido.'),
  body('Monto').notEmpty().withMessage('Monto es requerido.').isFloat({ min: 0.01 }).withMessage('Monto debe ser mayor a 0.'),
  body('Metodo_pago').notEmpty().withMessage('Método de pago es requerido.'),
  body('fecha_gasto').notEmpty().withMessage('Fecha del gasto es requerida.'),
];

router.get('/estadisticas', auth, gastosController.getEstadisticas);
router.get('/', auth, gastosController.getAll);
router.get('/:id', auth, gastosController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'TESORERO'), gastoValidation, handleValidation, gastosController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'TESORERO'), gastosController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), gastosController.anular);

module.exports = router;
