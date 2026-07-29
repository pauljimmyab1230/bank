const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class Usuario {
  static async findById(id) {
    const [rows] = await pool.query(
      'SELECT idUsuario, Nombres, Apellido_paterno, Apellido_materno, username, correo, telefono, Rol, Estado, ultimo_acceso, created_at FROM Usuario WHERE idUsuario = ?',
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', rol = null, estado = null } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (Nombres LIKE ? OR Apellido_paterno LIKE ? OR username LIKE ? OR correo LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (rol) {
      where += ' AND Rol = ?';
      params.push(rol);
    }

    if (estado !== null && estado !== undefined) {
      where += ' AND Estado = ?';
      params.push(estado);
    }

    const [countResult] = await pool.query(`SELECT COUNT(*) AS total FROM Usuario ${where}`, params);
    const total = countResult[0].total;

    const dataQuery = `SELECT idUsuario, Nombres, Apellido_paterno, Apellido_materno, username, correo, telefono, Rol, Estado, ultimo_acceso, created_at
      FROM Usuario ${where} ORDER BY idUsuario DESC LIMIT ? OFFSET ?`;
    const [rows] = await pool.query(dataQuery, [...params, Number(limit), Number(offset)]);

    return {
      data: rows,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
    };
  }

  static async findByUsername(username) {
    const [rows] = await pool.query('SELECT * FROM Usuario WHERE username = ?', [username]);
    return rows[0] || null;
  }

  static async create(data) {
    const Nombres = (data.Nombres || '').trim();
    const Apellido_paterno = (data.Apellido_paterno || '').trim();
    const Apellido_materno = (data.Apellido_materno || '').trim() || null;
    const username = (data.username || '').trim();
    const password = (data.password || '').trim();
    const correo = (data.correo || '').trim() || null;
    const telefono = (data.telefono || '').trim() || null;
    const Rol = data.Rol || 'SECRETARIO';
    const Estado = data.Estado || 'A';

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO Usuario
        (Nombres, Apellido_paterno, Apellido_materno, username, password, correo, telefono, Rol, Estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [Nombres, Apellido_paterno, Apellido_materno, username, hashedPassword, correo, telefono, Rol, Estado]
    );

    return result.insertId;
  }

  static async update(id, data) {
    const fields = {};

    if (data.Nombres !== undefined) fields.Nombres = (data.Nombres || '').trim();
    if (data.Apellido_paterno !== undefined) fields.Apellido_paterno = (data.Apellido_paterno || '').trim();
    if (data.Apellido_materno !== undefined) fields.Apellido_materno = (data.Apellido_materno || '').trim() || null;
    if (data.username !== undefined) fields.username = (data.username || '').trim();
    if (data.correo !== undefined) fields.correo = (data.correo || '').trim() || null;
    if (data.telefono !== undefined) fields.telefono = (data.telefono || '').trim() || null;
    if (data.Rol !== undefined) fields.Rol = data.Rol;
    if (data.Estado !== undefined) fields.Estado = data.Estado;

    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(fields)) {
      setClauses.push(`${key} = ?`);
      values.push(value);
    }

    if (data.password) {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      setClauses.push('password = ?');
      values.push(hashedPassword);
    }

    if (setClauses.length === 0) return false;

    values.push(id);
    const [result] = await pool.query(
      `UPDATE Usuario SET ${setClauses.join(', ')} WHERE idUsuario = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query('DELETE FROM Usuario WHERE idUsuario = ?', [id]);
    return result.affectedRows > 0;
  }

  static async updateLastAccess(id) {
    const [result] = await pool.query(
      'UPDATE Usuario SET ultimo_acceso = NOW() WHERE idUsuario = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Usuario;
