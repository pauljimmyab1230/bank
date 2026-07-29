const Acta = require('../models/Acta');

const actasController = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, search = '', estado = '' } = req.query;
      const result = await Acta.findAll({ page, limit, search, estado });
      res.json({
        actas: result.data,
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
      const acta = await Acta.findById(req.params.id);
      if (!acta) return res.status(404).json({ error: 'Acta no encontrada.' });
      res.json(acta);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const acta = await Acta.create(req.body);
      res.status(201).json({ message: 'Acta creada exitosamente.', acta });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Acta.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Acta no encontrada.' });
      res.json({ message: 'Acta actualizada exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async anular(req, res, next) {
    try {
      const updated = await Acta.delete(req.params.id);
      if (!updated) return res.status(404).json({ error: 'Acta no encontrada.' });
      res.json({ message: 'Acta anulada exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async updateEstado(req, res, next) {
    try {
      const { Estado } = req.body;
      if (!Estado) return res.status(400).json({ error: 'El estado es requerido.' });
      const updated = await Acta.updateEstado(req.params.id, Estado);
      if (!updated) return res.status(404).json({ error: 'Acta no encontrada.' });
      res.json({ message: 'Estado actualizado exitosamente.' });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = actasController;
