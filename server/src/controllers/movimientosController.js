const MovimientoCaja = require('../models/MovimientoCaja');

const movimientosController = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, tipo = '', origen = '', fecha_desde = '', fecha_hasta = '' } = req.query;
      const result = await MovimientoCaja.findAll({ page, limit, tipo, origen, fecha_desde, fecha_hasta });
      res.json({
        movimientos: result.data,
        pagination: {
          page: result.page,
          pages: result.totalPages,
          total: result.total,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const movimiento = await MovimientoCaja.findById(req.params.id);
      if (!movimiento) return res.status(404).json({ error: 'Movimiento no encontrado.' });
      res.json(movimiento);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { fecha_movimiento, tipo, Origen, concepto, monto, Observacion, Gasto_idGasto } = req.body;

      if (!fecha_movimiento || !tipo || !Origen || !concepto || !monto) {
        return res.status(400).json({ error: 'Campos requeridos faltantes.' });
      }

      if (!['INGRESO', 'EGRESO'].includes(tipo)) {
        return res.status(400).json({ error: 'Tipo debe ser INGRESO o EGRESO.' });
      }

      if (!['APORTE', 'PRESTAMO', 'PAGO', 'GASTO'].includes(Origen)) {
        return res.status(400).json({ error: 'Origen inválido.' });
      }

      if (Number(monto) <= 0) {
        return res.status(400).json({ error: 'El monto debe ser mayor a 0.' });
      }

      const id = await MovimientoCaja.create({
        fecha_movimiento, tipo, Origen, concepto, monto, Observacion, Gasto_idGasto
      }, req.user.id);

      res.status(201).json({ message: 'Movimiento registrado exitosamente.', id });
    } catch (error) {
      next(error);
    }
  },

  async getSaldoActual(req, res, next) {
    try {
      const saldo = await MovimientoCaja.getSaldoActual();
      res.json({ saldo });
    } catch (error) {
      next(error);
    }
  },

  async getHistorialMensual(req, res, next) {
    try {
      const meses = parseInt(req.query.meses) || 12;
      const historial = await MovimientoCaja.getHistorialMensual(meses);
      res.json(historial);
    } catch (error) {
      next(error);
    }
  },

  async getResumen(req, res, next) {
    try {
      const { fecha_desde = '', fecha_hasta = '' } = req.query;
      const resumen = await MovimientoCaja.getResumen(fecha_desde || null, fecha_hasta || null);
      res.json(resumen);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = movimientosController;
