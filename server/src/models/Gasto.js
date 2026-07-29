const { pool } = require('../config/database');

class Gasto {
  static async findById(id) {
    const [rows] = await pool.query(
      `      SELECT g.*, u.Nombres as Usuario_Nombre, u.correo as Usuario_Email
       FROM Gasto g
       JOIN Usuario u ON g.Usuario_idUsuario = u.idUsuario
       WHERE g.idGasto = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', estado = '', metodo_pago = '', fecha_desde = '', fecha_hasta = '' } = {}) {
    let query = `
      SELECT g.*, u.Nombres as Usuario_Nombre
      FROM Gasto g
      JOIN Usuario u ON g.Usuario_idUsuario = u.idUsuario
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (g.Concepto LIKE ? OR g.Numero_comprobante LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s);
    }

    if (estado) {
      query += ` AND g.estado = ?`;
      params.push(estado);
    }

    if (metodo_pago) {
      query += ` AND g.Metodo_pago = ?`;
      params.push(metodo_pago);
    }

    if (fecha_desde) {
      query += ` AND g.fecha_gasto >= ?`;
      params.push(fecha_desde);
    }

    if (fecha_hasta) {
      query += ` AND g.fecha_gasto <= ?`;
      params.push(fecha_hasta);
    }

    const countQuery = query.replace(
      /SELECT g\.\*, u\.Nombres.*?FROM/s,
      'SELECT COUNT(*) as total FROM'
    );
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const safePage = parseInt(page) || 1;
    const safeLimit = parseInt(limit) || 10;

    query += ` ORDER BY g.fecha_gasto DESC LIMIT ? OFFSET ?`;
    params.push(safeLimit, (safePage - 1) * safeLimit);

    const [rows] = await pool.query(query, params);

    return {
      data: rows,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  static async create(data, usuario_id) {
    const {
      Numero_comprobante, fecha_gasto, Concepto, Descripcion,
      Monto, Metodo_pago, numero_operacion, estado
    } = data;

    const [result] = await pool.query(
      `INSERT INTO Gasto
        (Numero_comprobante, fecha_gasto, Concepto, Descripcion, Monto, Metodo_pago, numero_operacion, estado, Usuario_idUsuario)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [Numero_comprobante, fecha_gasto, Concepto, Descripcion || null, Monto, Metodo_pago || 'EFECTIVO', numero_operacion || null, estado || 'REGISTRADO', usuario_id]
    );

    return result.insertId;
  }

  static async update(id, data) {
    const fields = {
      Numero_comprobante: data.Numero_comprobante,
      fecha_gasto: data.fecha_gasto,
      Concepto: data.Concepto,
      Descripcion: data.Descripcion,
      Monto: data.Monto,
      Metodo_pago: data.Metodo_pago,
      numero_operacion: data.numero_operacion,
      estado: data.estado,
    };

    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        setClauses.push(`${key} = COALESCE(?, ${key})`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) return false;

    values.push(id);
    const [result] = await pool.query(
      `UPDATE Gasto SET ${setClauses.join(', ')} WHERE idGasto = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [result] = await conn.query(
        "UPDATE Gasto SET estado = 'ANULADO' WHERE idGasto = ? AND estado = 'REGISTRADO'",
        [id]
      );

      if (result.affectedRows > 0) {
        const [mov] = await conn.query(
          "SELECT idMovimientoCaja, monto, tipo FROM MovimientoCaja WHERE Gasto_idGasto = ?",
          [id]
        );

        if (mov.length > 0) {
          const movId = mov[0].idMovimientoCaja;
          const montoEliminado = Number(mov[0].monto);
          const signo = mov[0].tipo === 'INGRESO' ? -1 : 1;

          await conn.query("DELETE FROM MovimientoCaja WHERE idMovimientoCaja = ?", [movId]);

          const [posteriores] = await conn.query(
            "SELECT idMovimientoCaja, SaldoCaja, tipo, monto FROM MovimientoCaja WHERE idMovimientoCaja > ? ORDER BY idMovimientoCaja",
            [movId]
          );

          let saldoCorregir = signo * montoEliminado;
          for (const row of posteriores) {
            const nuevoSaldo = Number(row.SaldoCaja) + saldoCorregir;
            await conn.query(
              "UPDATE MovimientoCaja SET SaldoCaja = ? WHERE idMovimientoCaja = ?",
              [nuevoSaldo, row.idMovimientoCaja]
            );
          }
        }
      }

      await conn.commit();
      return result.affectedRows > 0;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async getEstadisticas(fecha_desde, fecha_hasta) {
    let where = "WHERE g.estado = 'REGISTRADO'";
    const params = [];

    if (fecha_desde) {
      where += ` AND g.fecha_gasto >= ?`;
      params.push(fecha_desde);
    }

    if (fecha_hasta) {
      where += ` AND g.fecha_gasto <= ?`;
      params.push(fecha_hasta);
    }

    const [total] = await pool.query(
      `SELECT COUNT(*) as total, SUM(Monto) as suma FROM Gasto g ${where}`,
      params
    );

    const [anulados] = await pool.query(
      `SELECT COUNT(*) as total FROM Gasto g WHERE g.estado = 'ANULADO'`,
      []
    );

    const [porMetodo] = await pool.query(
      `SELECT Metodo_pago, COUNT(*) as total, SUM(Monto) as suma
       FROM Gasto g ${where}
       GROUP BY Metodo_pago`,
      params
    );

    const [porConcepto] = await pool.query(
      `SELECT Concepto, COUNT(*) as total, SUM(Monto) as suma
       FROM Gasto g ${where}
       GROUP BY Concepto
       ORDER BY suma DESC`,
      params
    );

    return {
      total_gastos: total[0].total,
      monto_total: total[0].suma || 0,
      gastos_registrados: total[0].total,
      gastos_anulados: anulados[0].total,
      por_metodo_pago: porMetodo,
      por_concepto: porConcepto,
    };
  }
}

module.exports = Gasto;
