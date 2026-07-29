const Asistencia = require('../models/Asistencia');

const asistenciaController = {
  async getAll(req, res, next) {
    try {
      const { reunionId } = req.params;
      const asistencias = await Asistencia.findByReunion(reunionId);
      res.json(asistencias);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const asistencia = await Asistencia.findById(req.params.id);
      if (!asistencia) return res.status(404).json({ error: 'Asistencia no encontrada.' });
      res.json(asistencia);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { reunionId } = req.params;
      const { hora_registro, Estado, observacion, Socio_idSocio } = req.body;

      if (!Socio_idSocio) {
        return res.status(400).json({ error: 'El socio es requerido.' });
      }

      const asistencia = await Asistencia.create({
        hora_registro, Estado, observacion,
        Reunion_idReunion: reunionId, Socio_idSocio
      });

      res.status(201).json({ message: 'Asistencia registrada exitosamente.', asistencia });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Asistencia.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Asistencia no encontrada.' });
      const asistencia = await Asistencia.findById(req.params.id);
      res.json({ message: 'Asistencia actualizada exitosamente.', asistencia });
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      const deleted = await Asistencia.delete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Asistencia no encontrada.' });
      res.json({ message: 'Asistencia eliminada exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async bulkCreate(req, res, next) {
    try {
      const { reunionId } = req.params;
      const { asistencias } = req.body;

      if (!Array.isArray(asistencias) || asistencias.length === 0) {
        return res.status(400).json({ error: 'Se requiere un array de asistencias.' });
      }

      await Asistencia.bulkCreate(reunionId, asistencias);
      res.status(201).json({ message: 'Asistencias registradas exitosamente.' });
    } catch (error) {
      next(error);
    }
  },

  async getEstadisticas(req, res, next) {
    try {
      const { reunionId } = req.params;
      const stats = await Asistencia.getEstadisticas(reunionId);
      res.json(stats);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = asistenciaController;
