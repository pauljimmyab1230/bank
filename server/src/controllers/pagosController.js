const Pago = require('../models/Pago');

const pagosController = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, prestamo_id = '', socio_id = '' } = req.query;
      const result = await Pago.findAll({ page, limit, prestamo_id, socio_id });
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const pago = await Pago.findById(req.params.id);
      if (!pago) return res.status(404).json({ error: 'Pago no encontrado.' });
      res.json(pago);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const {
        numero_recibo, Fecha_pago, Monto, Metodo_pago, numero_operacion,
        Observacion, Numero_comprobante, Estado, Cuotas_idCuotas, Cuotas_Prestamo_idPrestamo
      } = req.body;

      if (!Fecha_pago || !Monto || !Cuotas_idCuotas || !Cuotas_Prestamo_idPrestamo) {
        return res.status(400).json({ error: 'Campos requeridos faltantes.' });
      }

      const pagoId = await Pago.create({
        numero_recibo, Fecha_pago, Monto, Metodo_pago, numero_operacion,
        Observacion, Numero_comprobante, Estado, Cuotas_idCuotas, Cuotas_Prestamo_idPrestamo
      }, req.user.id);

      res.status(201).json({ message: 'Pago registrado exitosamente.', id: pagoId });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Pago.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Pago no encontrado.' });
      const pago = await Pago.findById(req.params.id);
      res.json({ message: 'Pago actualizado exitosamente.', pago });
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      const deleted = await Pago.delete(req.params.id, req.user.id);
      if (!deleted) return res.status(404).json({ error: 'Pago no encontrado.' });
      res.json({ message: 'Pago anulado exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async getByPrestamo(req, res, next) {
    try {
      const pagos = await Pago.getByPrestamo(req.params.prestamoId);
      res.json(pagos);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = pagosController;
