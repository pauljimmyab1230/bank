const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth, checkRole } = require('../middleware/auth');
const pagosController = require('../controllers/pagosController');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Datos inválidos.', details: errors.array().map(e => e.msg) });
  }
  next();
};

const pagoValidation = [
  body('Cuotas_idCuotas').notEmpty().withMessage('Cuota es requerida.'),
  body('Monto').notEmpty().withMessage('Monto es requerido.').isFloat({ min: 0.01 }).withMessage('Monto debe ser mayor a 0.'),
  body('Metodo_pago').notEmpty().withMessage('Método de pago es requerido.'),
];

router.get('/prestamo/:prestamoId', auth, pagosController.getByPrestamo);
router.get('/', auth, pagosController.getAll);
router.get('/:id', auth, pagosController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'TESORERO'), pagoValidation, handleValidation, pagosController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'TESORERO'), pagosController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), pagosController.delete);

module.exports = router;
