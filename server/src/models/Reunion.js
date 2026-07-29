const { pool } = require('../config/database');

class Reunion {
  static async findById(id) {
    const [rows] = await pool.query(
      `      SELECT r.*, u.Nombres AS Usuario_nombre, u.correo AS Usuario_email
       FROM Reunion r
       LEFT JOIN Usuario u ON r.Usuario_idUsuario = u.idUsuario
       WHERE r.idReunion = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', estado = '', tipo = '' } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (titulo LIKE ? OR Lugar LIKE ? OR Descripcion LIKE ? OR Numero LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (estado) {
      where += ' AND Estado = ?';
      params.push(estado);
    }

    if (tipo) {
      where += ' AND Tipo = ?';
      params.push(tipo);
    }

    const countQuery = `SELECT COUNT(*) AS total FROM Reunion ${where}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const dataQuery = `
      SELECT r.*, u.Nombres AS Usuario_nombre
      FROM Reunion r
      LEFT JOIN Usuario u ON r.Usuario_idUsuario = u.idUsuario
      ${where}
      ORDER BY r.Fecha DESC, r.hora_inicio DESC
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
      `SELECT Numero FROM Reunion WHERE Numero LIKE 'REU-%' ORDER BY idReunion DESC LIMIT 1`
    );

    if (rows.length === 0) return 'REU-000001';

    const lastNum = parseInt(rows[0].Numero.replace('REU-', ''), 10);
    const nextNum = lastNum + 1;
    return `REU-${String(nextNum).padStart(6, '0')}`;
  }

  static async create(data, usuario_id) {
    const Numero = await this.generateNumero();
    const {
      Fecha, hora_inicio, hora_fin, Lugar, Tipo,
      titulo, Agendas, Descripcion, Estado
    } = data;

    const formatoHora = (fecha, hora) => {
      if (!fecha || !hora) return null;
      const h = hora.length === 5 ? `${hora}:00` : hora;
      return `${fecha} ${h}`;
    };

    const [result] = await pool.query(
      `INSERT INTO Reunion
        (Numero, Fecha, hora_inicio, hora_fin, Lugar, Tipo, titulo, Agendas, Descripcion, Estado, Usuario_idUsuario)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Numero, Fecha, formatoHora(Fecha, hora_inicio), formatoHora(Fecha, hora_fin),
        Lugar, Tipo, titulo, Agendas || null, Descripcion || null, Estado ?? 'PROGRAMADA', usuario_id
      ]
    );

    return this.findById(result.insertId);
  }

  static async update(id, data) {
    const formatoHora = (fecha, hora) => {
      if (!fecha || !hora) return null;
      const h = hora.length === 5 ? `${hora}:00` : hora;
      return `${fecha} ${h}`;
    };

    const Fecha = data.Fecha;
    const fields = {};
    if (data.Fecha !== undefined) fields.Fecha = data.Fecha;
    if (data.hora_inicio !== undefined) fields.hora_inicio = formatoHora(Fecha || '', data.hora_inicio);
    if (data.hora_fin !== undefined) fields.hora_fin = formatoHora(Fecha || '', data.hora_fin);
    if (data.Lugar !== undefined) fields.Lugar = data.Lugar;
    if (data.Tipo !== undefined) fields.Tipo = data.Tipo;
    if (data.titulo !== undefined) fields.titulo = data.titulo;
    if (data.Agendas !== undefined) fields.Agendas = data.Agendas;
    if (data.Descripcion !== undefined) fields.Descripcion = data.Descripcion;
    if (data.Estado !== undefined) fields.Estado = data.Estado;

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
      `UPDATE Reunion SET ${setClauses.join(', ')} WHERE idReunion = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query(
      `UPDATE Reunion SET Estado = 'CANCELADA' WHERE idReunion = ?`,
      [id]
    );
    return result.affectedRows > 0;
  }

  static async updateEstado(id, estado) {
    const [result] = await pool.query(
      `UPDATE Reunion SET Estado = ? WHERE idReunion = ?`,
      [estado, id]
    );
    return result.affectedRows > 0;
  }

  static async getProxima() {
    const [rows] = await pool.query(
      `SELECT r.*, u.Nombres AS Usuario_nombre
       FROM Reunion r
       LEFT JOIN Usuario u ON r.Usuario_idUsuario = u.idUsuario
       WHERE r.Estado = 'PROGRAMADA'
         AND (r.Fecha >= CURDATE())
       ORDER BY r.Fecha ASC, r.hora_inicio ASC
       LIMIT 1`
    );
    return rows[0] || null;
  }
}

module.exports = Reunion;
