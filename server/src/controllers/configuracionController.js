const Configuracion = require('../models/Configuracion');
const { auth, checkRole } = require('../middleware/auth');

const configuracionController = {
  async getAll(req, res, next) {
    try {
      const config = await Configuracion.getAll();
      res.json(config);
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Configuracion.update(req.body);
      if (!updated) return res.status(400).json({ error: 'No se pudo actualizar la configuración.' });
      const config = await Configuracion.getAll();
      res.json({ message: 'Configuración actualizada exitosamente.', config });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = configuracionController;
