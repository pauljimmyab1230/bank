const Miembro = require('../models/Miembro');

exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', estado = '' } = req.query;
    const result = await Miembro.findAll({ page, limit, search, estado });
    res.json(result);
  } catch (error) {
    console.error('Error al obtener miembros:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener miembros.' });
  }
};

exports.getById = async (req, res) => {
  try {
    const miembro = await Miembro.findById(req.params.id);
    if (!miembro) {
      return res.status(404).json({ error: 'Miembro no encontrado.' });
    }
    res.json(miembro);
  } catch (error) {
    console.error('Error al obtener miembro:', error);
    res.status(500).json({ error: 'Error al obtener miembro.' });
  }
};

exports.create = async (req, res) => {
  try {
    const { cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil, telefono, direccion, ciudad, ocupacion, salario_mensual } = req.body;

    if (!cedula || !nombre || !apellido) {
      return res.status(400).json({ error: 'Cédula, nombre y apellido son requeridos.' });
    }

    const miembro = await Miembro.create({
      cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil,
      telefono, direccion, ciudad, ocupacion, salario_mensual
    });

    res.status(201).json({ message: 'Miembro creado exitosamente.', miembro });
  } catch (error) {
    console.error('Error al crear miembro:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un miembro con esa cédula.' });
    }
    res.status(500).json({ error: 'Error al crear miembro.' });
  }
};

exports.update = async (req, res) => {
  try {
    const { cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil, telefono, direccion, ciudad, ocupacion, salario_mensual, estado, observaciones } = req.body;

    const miembro = await Miembro.update(req.params.id, {
      cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil,
      telefono, direccion, ciudad, ocupacion, salario_mensual, estado, observaciones
    });

    res.json({ message: 'Miembro actualizado exitosamente.', miembro });
  } catch (error) {
    console.error('Error al actualizar miembro:', error);
    res.status(500).json({ error: 'Error al actualizar miembro.' });
  }
};

exports.delete = async (req, res) => {
  try {
    const deleted = await Miembro.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Miembro no encontrado.' });
    }
    res.json({ message: 'Miembro eliminado exitosamente.' });
  } catch (error) {
    console.error('Error al eliminar miembro:', error);
    res.status(500).json({ error: 'Error al eliminar miembro.' });
  }
};

exports.getEstadisticas = async (req, res) => {
  try {
    const stats = await Miembro.getEstadisticas();
    res.json(stats);
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas.' });
  }
};
