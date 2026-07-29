const { pool } = require('../config/database');

class Asistencia {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT a.*,
              r.Numero AS Reunion_numero, r.titulo AS Reunion_titulo, r.Fecha AS Reunion_fecha,
              s.Nombres AS Socio_nombres, s.Apellido_paterno, s.Apellido_materno, s.Codigo AS Socio_codigo
       FROM Asistencia a
       LEFT JOIN Reunion r ON a.Reunion_idReunion = r.idReunion
       LEFT JOIN Socio s ON a.Socio_idSocio = s.idSocio
       WHERE a.idAsistencia = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findByReunion(reunion_id) {
    const [rows] = await pool.query(
      `SELECT a.*,
              s.Nombres AS Socio_nombres, s.Apellido_paterno, s.Apellido_materno,
              s.Codigo AS Socio_codigo, s.Dni AS Socio_dni
       FROM Asistencia a
       LEFT JOIN Socio s ON a.Socio_idSocio = s.idSocio
       WHERE a.Reunion_idReunion = ?
       ORDER BY s.Apellido_paterno, s.Apellido_materno`,
      [reunion_id]
    );
    return rows;
  }

  static async findBySocio(socio_id) {
    const [rows] = await pool.query(
      `SELECT a.*,
              r.Numero AS Reunion_numero, r.titulo AS Reunion_titulo,
              r.Fecha AS Reunion_fecha, r.Tipo AS Reunion_tipo
       FROM Asistencia a
       LEFT JOIN Reunion r ON a.Reunion_idReunion = r.idReunion
       WHERE a.Socio_idSocio = ?
       ORDER BY r.Fecha DESC`,
      [socio_id]
    );
    return rows;
  }

  static async create(data) {
    const {
      hora_registro, Estado, observacion,
      Reunion_idReunion, Socio_idSocio
    } = data;

    const [result] = await pool.query(
      `INSERT INTO Asistencia
        (hora_registro, Estado, observacion, Reunion_idReunion, Socio_idSocio)
       VALUES (?, ?, ?, ?, ?)`,
      [
        hora_registro || new Date().toISOString().slice(0, 19).replace('T', ' '),
        Estado ?? 'A',
        observacion || null,
        Reunion_idReunion,
        Socio_idSocio
      ]
    );

    return this.findById(result.insertId);
  }

  static async update(id, data) {
    const fields = {
      hora_registro: data.hora_registro,
      Estado: data.Estado,
      observacion: data.observacion,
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
      `UPDATE Asistencia SET ${setClauses.join(', ')} WHERE idAsistencia = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query(
      'DELETE FROM Asistencia WHERE idAsistencia = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  static async getEstadisticas(reunion_id) {
    const [rows] = await pool.query(
      `SELECT Estado, COUNT(*) AS total
       FROM Asistencia
       WHERE Reunion_idReunion = ?
       GROUP BY Estado`,
      [reunion_id]
    );

    const estadisticas = { A: 0, F: 0, J: 0, T: 0, total: 0 };
    for (const row of rows) {
      estadisticas[row.Estado] = row.total;
      estadisticas.total += row.total;
    }

    return estadisticas;
  }

  static async bulkCreate(reunion_id, asistencias) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const values = asistencias.map(a => [
        a.hora_registro || new Date().toISOString().slice(0, 19).replace('T', ' '),
        a.Estado ?? 'A',
        a.observacion || null,
        reunion_id,
        a.Socio_idSocio
      ]);

      if (values.length > 0) {
        const placeholders = values.map(() => '(?, ?, ?, ?, ?)').join(', ');
        const flatValues = values.flat();

        await connection.query(
          `INSERT INTO Asistencia
            (hora_registro, Estado, observacion, Reunion_idReunion, Socio_idSocio)
           VALUES ${placeholders}`,
          flatValues
        );
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = Asistencia;
