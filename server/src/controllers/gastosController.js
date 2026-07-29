const Gasto = require('../models/Gasto');
const MovimientoCaja = require('../models/MovimientoCaja');

const gastosController = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, search = '', estado = '', metodo_pago = '', fecha_desde = '', fecha_hasta = '' } = req.query;
      const result = await Gasto.findAll({ page, limit, search, estado, metodo_pago, fecha_desde, fecha_hasta });
      res.json({
        gastos: result.data,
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
      const gasto = await Gasto.findById(req.params.id);
      if (!gasto) return res.status(404).json({ error: 'Gasto no encontrado.' });
      res.json(gasto);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { Numero_comprobante, fecha_gasto, Concepto, Descripcion, Monto, Metodo_pago, numero_operacion } = req.body;

      if (!Concepto || !Monto || !fecha_gasto) {
        return res.status(400).json({ error: 'Concepto, Monto y fecha son requeridos.' });
      }

      const id = await Gasto.create({
        Numero_comprobante, fecha_gasto, Concepto, Descripcion, Monto, Metodo_pago, numero_operacion
      }, req.user.id);

      await MovimientoCaja.create({
        fecha_movimiento: fecha_gasto,
        tipo: 'EGRESO',
        Origen: 'GASTO',
        concepto: `${Concepto}`,
        monto: Monto,
        Observacion: Descripcion || null,
        Gasto_idGasto: id,
      }, req.user.id);

      res.status(201).json({ message: 'Gasto registrado exitosamente.', id });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Gasto.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Gasto no encontrado.' });
      res.json({ message: 'Gasto actualizado exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async anular(req, res, next) {
    try {
      const deleted = await Gasto.delete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Gasto no encontrado.' });
      res.json({ message: 'Gasto anulado exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async getEstadisticas(req, res, next) {
    try {
      const { fecha_desde = '', fecha_hasta = '' } = req.query;
      const stats = await Gasto.getEstadisticas(fecha_desde || null, fecha_hasta || null);
      res.json(stats);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = gastosController;
