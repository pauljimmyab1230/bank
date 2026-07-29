const { pool } = require('../config/database');

class Socio {
  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM Socio WHERE idSocio = ?', [id]);
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', estado = null } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (safePage - 1) * safeLimit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (Nombres LIKE ? OR Apellido_paterno LIKE ? OR Dni LIKE ? OR Codigo LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (estado !== null && estado !== undefined) {
      where += ' AND Estado = ?';
      params.push(estado);
    }

    const countQuery = `SELECT COUNT(*) AS total FROM Socio ${where}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const dataQuery = `SELECT * FROM Socio ${where} ORDER BY idSocio DESC LIMIT ? OFFSET ?`;
    const [rows] = await pool.query(dataQuery, [...params, safeLimit, offset]);

    return {
      data: rows,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  static async create(data) {
    const {
      Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
      Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil
    } = data;

    const [result] = await pool.query(
      `INSERT INTO Socio
        (Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
         Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
       [Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
       Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado ?? 'A', Estado_Civil]
    );

    return result.insertId;
  }

  static async update(id, data) {
    const fields = {
      Codigo: data.Codigo,
      Dni: data.Dni,
      Nombres: data.Nombres,
      Apellido_paterno: data.Apellido_paterno,
      Apellido_materno: data.Apellido_materno,
      Genero: data.Genero,
      Fecha_nacimiento: data.Fecha_nacimiento,
      Telefono: data.Telefono,
      Direccion: data.Direccion,
      Fecha_ingreso: data.Fecha_ingreso,
      Estado: data.Estado,
      Estado_Civil: data.Estado_Civil,
    };

    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== null) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) return false;

    values.push(id);
    const [result] = await pool.query(
      `UPDATE Socio SET ${setClauses.join(', ')} WHERE idSocio = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query(
      "UPDATE Socio SET Estado = 'R' WHERE idSocio = ? AND Estado != 'R'",
      [id]
    );
    return result.affectedRows > 0;
  }

  static async getEstadisticas() {
    const [rows] = await pool.query(
      `SELECT Estado, COUNT(*) AS total FROM Socio GROUP BY Estado`
    );
    return rows;
  }

  static async getNextCodigo() {
    const [rows] = await pool.query(
      `SELECT Codigo FROM Socio WHERE Codigo REGEXP '^SOC-[0-9]+$' ORDER BY CAST(SUBSTRING(Codigo, 5) AS UNSIGNED) DESC LIMIT 1`
    );

    if (rows.length === 0) return 'SOC-0001';

    const lastCodigo = rows[0].Codigo;
    const lastNum = parseInt(lastCodigo.replace('SOC-', ''), 10);
    if (isNaN(lastNum)) return 'SOC-0001';
    const nextNum = lastNum + 1;
    return `SOC-${String(nextNum).padStart(4, '0')}`;
  }
}

module.exports = Socio;
