const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET no está definido en las variables de entorno.');
  process.exit(1);
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const generateToken = (user) => {
  return jwt.sign(
    { id: user.idUsuario, username: user.username, Rol: user.Rol },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Identificador y contraseña son requeridos.' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM Usuario WHERE username = ? OR correo = ?',
      [identifier, identifier]
    );

    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Credenciales incorrectas.' });
    }

    if (user.Estado === 'I') {
      return res.status(403).json({ error: 'Cuenta inactiva.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales incorrectas.' });
    }

    await pool.query(
      'UPDATE Usuario SET ultimo_acceso = NOW() WHERE idUsuario = ?',
      [user.idUsuario]
    );

    const token = generateToken(user);

    res.json({
      message: 'Inicio de sesión exitoso.',
      token,
      user: {
        id: user.idUsuario,
        Nombres: user.Nombres,
        Apellido_paterno: user.Apellido_paterno,
        Apellido_materno: user.Apellido_materno,
        username: user.username,
        correo: user.correo,
        telefono: user.telefono,
        Rol: user.Rol,
        Estado: user.Estado,
        ultimo_acceso: new Date(),
      },
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error.message, error.stack);
    res.status(500).json({ error: 'Error al iniciar sesión.' });
  }
};

exports.register = async (req, res) => {
  try {
    const { Nombres, Apellido_paterno, Apellido_materno, username, email, password, correo, telefono } = req.body;

    if (!Nombres || !Apellido_paterno || !username || !password) {
      return res.status(400).json({ error: 'Nombres, apellido paterno, usuario y contraseña son requeridos.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
    }

    const existingUser = await pool.query(
      'SELECT idUsuario FROM Usuario WHERE username = ?',
      [username.trim()]
    );
    if (existingUser[0].length > 0) {
      return res.status(409).json({ error: 'El nombre de usuario ya está en uso.' });
    }

    const emailToCheck = email || correo;
    if (emailToCheck) {
      const existingEmail = await pool.query(
        'SELECT idUsuario FROM Usuario WHERE correo = ?',
        [emailToCheck.trim()]
      );
      if (existingEmail[0].length > 0) {
        return res.status(409).json({ error: 'El correo electrónico ya está registrado.' });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO Usuario (Nombres, Apellido_paterno, Apellido_materno, username, password, correo, telefono, Rol, Estado, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'SECRETARIO', 'A', NOW())`,
      [
        Nombres.trim(),
        Apellido_paterno.trim(),
        (Apellido_materno || '').trim() || '',
        username.trim(),
        hashedPassword,
        emailToCheck?.trim() || null,
        telefono?.trim() || null,
      ]
    );

    const newUser = {
      id: result.insertId,
      Nombres: Nombres.trim(),
      Apellido_paterno: Apellido_paterno.trim(),
      Apellido_materno: (Apellido_materno || '').trim(),
      username: username.trim(),
      correo: emailToCheck?.trim() || null,
      telefono: telefono?.trim() || null,
      Rol: 'SECRETARIO',
      Estado: 'A',
    };

    const token = jwt.sign(
      { id: newUser.id, username: newUser.username, Rol: newUser.Rol },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      message: 'Registro exitoso.',
      token,
      user: newUser,
    });
  } catch (error) {
    console.error('Error al registrar:', error.message);
    res.status(500).json({ error: 'Error al registrar usuario.' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT idUsuario, Nombres, Apellido_paterno, Apellido_materno, username, correo, telefono, Rol, Estado, ultimo_acceso, created_at
       FROM Usuario WHERE idUsuario = ?`,
      [req.user.id]
    );

    const user = rows[0];

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Error al obtener perfil:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener perfil.' });
  }
};
