const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth, checkRole } = require('../middleware/auth');
const prestamosController = require('../controllers/prestamosController');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Datos inválidos.', details: errors.array().map(e => e.msg) });
  }
  next();
};

const prestamoValidation = [
  body('Socio_idSocio').notEmpty().withMessage('Socio es requerido.'),
  body('Monto').notEmpty().withMessage('Monto es requerido.').isFloat({ min: 0.01 }).withMessage('Monto debe ser mayor a 0.'),
  body('tasa_interes').notEmpty().withMessage('Tasa de interés es requerida.').isFloat({ min: 0 }).withMessage('Tasa de interés inválida.'),
  body('numero_cuotas').notEmpty().withMessage('Número de cuotas es requerido.').isInt({ min: 1 }).withMessage('Debe tener al menos 1 cuota.'),
];

router.get('/estadisticas', auth, prestamosController.getEstadisticas);
router.get('/', auth, prestamosController.getAll);
router.get('/:id', auth, prestamosController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'TESORERO'), prestamoValidation, handleValidation, prestamosController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'TESORERO'), prestamosController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), prestamosController.delete);
router.put('/:id/aprobar', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), prestamosController.aprobar);
router.put('/:id/desembolsar', auth, checkRole('ADMINISTRADOR', 'TESORERO'), prestamosController.desembolsar);
router.put('/:id/rechazar', auth, checkRole('ADMINISTRADOR', 'PRESIDENTE'), prestamosController.rechazar);
router.put('/:id/cancelar', auth, checkRole('ADMINISTRADOR', 'TESORERO'), prestamosController.cancelar);

module.exports = router;
