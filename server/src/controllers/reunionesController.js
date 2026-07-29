const Reunion = require('../models/Reunion');

const reunionesController = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, search = '', estado = '', tipo = '' } = req.query;
      const result = await Reunion.findAll({ page, limit, search, estado, tipo });
      res.json({
        reuniones: result.data,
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
      const reunion = await Reunion.findById(req.params.id);
      if (!reunion) return res.status(404).json({ error: 'Reunión no encontrada.' });
      res.json(reunion);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const reunion = await Reunion.create(req.body, req.user.id);
      res.status(201).json({ message: 'Reunión creada exitosamente.', reunion });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Reunion.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Reunión no encontrada.' });
      res.json({ message: 'Reunión actualizada exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async cancelar(req, res, next) {
    try {
      const updated = await Reunion.delete(req.params.id);
      if (!updated) return res.status(404).json({ error: 'Reunión no encontrada.' });
      res.json({ message: 'Reunión cancelada exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async updateEstado(req, res, next) {
    try {
      const { Estado } = req.body;
      if (!Estado) return res.status(400).json({ error: 'El estado es requerido.' });
      const updated = await Reunion.updateEstado(req.params.id, Estado);
      if (!updated) return res.status(404).json({ error: 'Reunión no encontrada.' });
      res.json({ message: 'Estado actualizado exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async getProxima(req, res, next) {
    try {
      const reunion = await Reunion.getProxima();
      res.json(reunion);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = reunionesController;
