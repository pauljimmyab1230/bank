const Usuario = require('../models/Usuario');

exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', rol = '', estado = '' } = req.query;
    const result = await Usuario.findAll({
      page,
      limit,
      search,
      rol: rol || null,
      estado: estado || null,
    });
    res.json({
      usuarios: result.data,
      pagination: {
        page: result.page,
        pages: result.totalPages,
        total: result.total,
      },
    });
  } catch (error) {
    console.error('Error al obtener usuarios:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener usuarios.' });
  }
};

exports.getById = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    res.json(usuario);
  } catch (error) {
    console.error('Error al obtener usuario:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener usuario.' });
  }
};

const VALID_ROLES = ['ADMINISTRADOR', 'PRESIDENTE', 'TESORERO', 'SECRETARIO'];
const VALID_STATES = ['A', 'I'];

exports.create = async (req, res) => {
  try {
    const {
      Nombres, Apellido_paterno, Apellido_materno,
      username, password, correo, telefono, Rol, Estado
    } = req.body;

    if (!Nombres || !Nombres.trim() || !username || !username.trim() || !password) {
      return res.status(400).json({ error: 'Nombres, username y password son requeridos.' });
    }

    if (!Apellido_paterno || !Apellido_paterno.trim()) {
      return res.status(400).json({ error: 'Apellido paterno es requerido.' });
    }

    if (Rol && !VALID_ROLES.includes(Rol)) {
      return res.status(400).json({ error: `Rol inválido. Valores válidos: ${VALID_ROLES.join(', ')}` });
    }

    if (Estado && !VALID_STATES.includes(Estado)) {
      return res.status(400).json({ error: `Estado inválido. Valores válidos: ${VALID_STATES.join(', ')}` });
    }

    const id = await Usuario.create({
      Nombres, Apellido_paterno, Apellido_materno,
      username, password, correo, telefono, Rol, Estado
    });

    res.status(201).json({ message: 'Usuario creado exitosamente.', id });
  } catch (error) {
    console.error('Error al crear usuario:', error.message, error.stack);
    if (error.code === 'ER_DUP_ENTRY') {
      if (error.message.includes('username')) {
        return res.status(409).json({ error: 'Ya existe un usuario con ese username.' });
      }
      if (error.message.includes('correo')) {
        return res.status(409).json({ error: 'Ya existe un usuario con ese correo.' });
      }
      return res.status(409).json({ error: 'Ya existe un registro con esos datos.' });
    }
    res.status(500).json({ error: 'Error al crear usuario.' });
  }
};

exports.update = async (req, res) => {
  try {
    const {
      Nombres, Apellido_paterno, Apellido_materno,
      username, password, correo, telefono, Rol, Estado
    } = req.body;

    if (Nombres !== undefined && (!Nombres || !Nombres.trim())) {
      return res.status(400).json({ error: 'Nombres no puede estar vacío.' });
    }

    if (Apellido_paterno !== undefined && (!Apellido_paterno || !Apellido_paterno.trim())) {
      return res.status(400).json({ error: 'Apellido paterno es requerido.' });
    }

    if (Rol !== undefined && !VALID_ROLES.includes(Rol)) {
      return res.status(400).json({ error: `Rol inválido. Valores válidos: ${VALID_ROLES.join(', ')}` });
    }

    if (Estado !== undefined && !VALID_STATES.includes(Estado)) {
      return res.status(400).json({ error: `Estado inválido. Valores válidos: ${VALID_STATES.join(', ')}` });
    }

    const updated = await Usuario.update(req.params.id, {
      Nombres, Apellido_paterno, Apellido_materno,
      username, password, correo, telefono, Rol, Estado
    });

    if (!updated) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    res.json({ message: 'Usuario actualizado exitosamente.' });
  } catch (error) {
    console.error('Error al actualizar usuario:', error.message, error.stack);
    if (error.code === 'ER_DUP_ENTRY') {
      if (error.message.includes('correo')) {
        return res.status(409).json({ error: 'Ya existe un usuario con ese correo.' });
      }
      if (error.message.includes('username')) {
        return res.status(409).json({ error: 'Ya existe un usuario con ese username.' });
      }
      return res.status(409).json({ error: 'Ya existe un registro con esos datos.' });
    }
    res.status(500).json({ error: 'Error al actualizar usuario.' });
  }
};

exports.delete = async (req, res) => {
  try {
    const deleted = await Usuario.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    res.json({ message: 'Usuario eliminado exitosamente.' });
  } catch (error) {
    console.error('Error al eliminar usuario:', error.message, error.stack);
    res.status(500).json({ error: 'Error al eliminar usuario.' });
  }
};
