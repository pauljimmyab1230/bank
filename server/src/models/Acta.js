const { pool } = require('../config/database');

class Acta {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT a.*,
              r.Numero AS Reunion_numero, r.titulo AS Reunion_titulo,
              r.Fecha AS Reunion_fecha, r.Tipo AS Reunion_tipo
       FROM Acta a
       LEFT JOIN Reunion r ON a.Reunion_idReunion = r.idReunion
       WHERE a.idActa = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', estado = '' } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (Titulo LIKE ? OR Numero LIKE ? OR Contenido LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    if (estado) {
      where += ' AND Estado = ?';
      params.push(estado);
    }

    const countQuery = `SELECT COUNT(*) AS total FROM Acta ${where}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const dataQuery = `
      SELECT a.*,
             r.Numero AS Reunion_numero, r.titulo AS Reunion_titulo, r.Fecha AS Reunion_fecha
      FROM Acta a
      LEFT JOIN Reunion r ON a.Reunion_idReunion = r.idReunion
      ${where}
      ORDER BY a.fecha_emision DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.query(dataQuery, [...params, Number(limit), Number(offset)]);

    return {
      data: rows,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
    };
  }

  static async generateNumero() {
    const [rows] = await pool.query(
      `SELECT Numero FROM Acta WHERE Numero LIKE 'ACT-%' ORDER BY idActa DESC LIMIT 1`
    );

    if (rows.length === 0) return 'ACT-000001';

    const lastNum = parseInt(rows[0].Numero.replace('ACT-', ''), 10);
    const nextNum = lastNum + 1;
    return `ACT-${String(nextNum).padStart(6, '0')}`;
  }

  static async create(data) {
    const Numero = await this.generateNumero();
    const { fecha_emision, Titulo, Contenido, Estado, Reunion_idReunion } = data;

    const [result] = await pool.query(
      `INSERT INTO Acta
        (Numero, fecha_emision, Titulo, Contenido, Estado, Reunion_idReunion)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Numero,
        fecha_emision || new Date().toISOString().slice(0, 10),
        Titulo,
        Contenido || null,
        Estado ?? 'BORRADOR',
        Reunion_idReunion
      ]
    );

    return this.findById(result.insertId);
  }

  static async update(id, data) {
    const fields = {
      fecha_emision: data.fecha_emision,
      Titulo: data.Titulo,
      Contenido: data.Contenido,
      Estado: data.Estado,
      Reunion_idReunion: data.Reunion_idReunion,
    };

    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) return false;

    values.push(id);
    const [result] = await pool.query(
      `UPDATE Acta SET ${setClauses.join(', ')} WHERE idActa = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query(
      `UPDATE Acta SET Estado = 'ANULADA' WHERE idActa = ?`,
      [id]
    );
    return result.affectedRows > 0;
  }

  static async updateEstado(id, estado) {
    const [result] = await pool.query(
      `UPDATE Acta SET Estado = ? WHERE idActa = ?`,
      [estado, id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Acta;
