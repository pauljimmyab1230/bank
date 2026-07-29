const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET no está definido en las variables de entorno.');
  process.exit(1);
}

const auth = async (req, res, next) => {
  const authHeader = req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const [rows] = await pool.query(
      'SELECT idUsuario, username, Rol, Estado, Nombres, Apellido_paterno, Apellido_materno FROM Usuario WHERE idUsuario = ?',
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Usuario no encontrado.' });
    }

    const user = rows[0];

    if (user.Estado === 'I') {
      return res.status(403).json({ error: 'Cuenta inactiva.' });
    }

    req.user = {
      id: user.idUsuario,
      username: user.username,
      Rol: user.Rol,
      Nombres: user.Nombres,
      Apellido_paterno: user.Apellido_paterno,
      Apellido_materno: user.Apellido_materno,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expirado.' });
    }
    return res.status(401).json({ error: 'Token inválido.' });
  }
};

const checkRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado.' });
    }

    if (!roles.includes(req.user.Rol)) {
      return res.status(403).json({ error: 'No tienes permiso para realizar esta acción.' });
    }

    next();
  };
};

module.exports = { auth, checkRole };
