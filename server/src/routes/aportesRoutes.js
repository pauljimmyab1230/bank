const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth, checkRole } = require('../middleware/auth');
const aportesController = require('../controllers/aportesController');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Datos inválidos.', details: errors.array().map(e => e.msg) });
  }
  next();
};

const aporteValidation = [
  body('Socio_idSocio').notEmpty().withMessage('Socio es requerido.'),
  body('Monto').notEmpty().withMessage('Monto es requerido.').isFloat({ min: 0.01 }).withMessage('Monto debe ser mayor a 0.'),
  body('periodo').notEmpty().withMessage('Periodo es requerido.'),
];

router.get('/estadisticas', auth, aportesController.getEstadisticas);
router.get('/check', auth, aportesController.checkExistente);
router.get('/socio/:socioId', auth, aportesController.getBySocio);
router.get('/', auth, aportesController.getAll);
router.get('/:id', auth, aportesController.getById);
router.post('/', auth, checkRole('ADMINISTRADOR', 'TESORERO'), aporteValidation, handleValidation, aportesController.create);
router.put('/:id', auth, checkRole('ADMINISTRADOR', 'TESORERO'), aportesController.update);
router.delete('/:id', auth, checkRole('ADMINISTRADOR'), aportesController.delete);

module.exports = router;
