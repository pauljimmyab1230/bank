const { pool } = require('../config/database');

class MovimientoCaja {
  static async findById(id) {
    const [rows] = await pool.query(
      `      SELECT mc.*, u.Nombres as Usuario_Nombre, u.correo as Usuario_Email
       FROM MovimientoCaja mc
       JOIN Usuario u ON mc.Usuario_idUsuario = u.idUsuario
       WHERE mc.idMovimientoCaja = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, tipo = '', origen = '', fecha_desde = '', fecha_hasta = '' } = {}) {
    let query = `
      SELECT mc.*, u.Nombres as Usuario_Nombre
      FROM MovimientoCaja mc
      JOIN Usuario u ON mc.Usuario_idUsuario = u.idUsuario
      WHERE 1=1
    `;
    const params = [];

    if (tipo) {
      query += ` AND mc.tipo = ?`;
      params.push(tipo);
    }

    if (origen) {
      query += ` AND mc.Origen = ?`;
      params.push(origen);
    }

    if (fecha_desde) {
      query += ` AND mc.fecha_movimiento >= ?`;
      params.push(fecha_desde);
    }

    if (fecha_hasta) {
      query += ` AND mc.fecha_movimiento <= ?`;
      params.push(fecha_hasta);
    }

    const countQuery = query.replace(
      /SELECT mc\.\*, u\.Nombres.*?FROM/s,
      'SELECT COUNT(*) as total FROM'
    );
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const safePage = parseInt(page) || 1;
    const safeLimit = parseInt(limit) || 10;

    query += ` ORDER BY mc.fecha_movimiento DESC LIMIT ? OFFSET ?`;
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
      fecha_movimiento, tipo, Origen, concepto, monto, Observacion, Gasto_idGasto
    } = data;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [lastSaldo] = await connection.query(
        'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1 FOR UPDATE'
      );
      const saldoAnterior = lastSaldo.length > 0 ? (parseFloat(lastSaldo[0].SaldoCaja) || 0) : 0;

      const montoNum = parseFloat(monto);
      let nuevoSaldo;
      if (tipo === 'INGRESO') {
        nuevoSaldo = saldoAnterior + montoNum;
      } else {
        nuevoSaldo = saldoAnterior - montoNum;
      }

      const [result] = await connection.query(
        `INSERT INTO MovimientoCaja
          (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Observacion, Usuario_idUsuario, Gasto_idGasto)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [fecha_movimiento, tipo, Origen, concepto, montoNum, nuevoSaldo, Observacion || null, usuario_id, Gasto_idGasto || null]
      );

      await connection.commit();

      return result.insertId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async getSaldoActual() {
    const [rows] = await pool.query(
      'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1'
    );
    if (rows.length === 0) {
      const [sum] = await pool.query(
        `SELECT SUM(CASE WHEN tipo = 'INGRESO' THEN monto ELSE -monto END) as saldo FROM MovimientoCaja`
      );
      return sum[0].saldo || 0;
    }
    return parseFloat(rows[0].SaldoCaja);
  }

  static async getHistorialMensual(meses = 12) {
    const [rows] = await pool.query(
      `SELECT
        DATE_FORMAT(fecha_movimiento, '%Y-%m') AS mes,
        tipo,
        Origen,
        SUM(monto) AS total,
        COUNT(*) AS cantidad
       FROM MovimientoCaja
       WHERE fecha_movimiento >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
       GROUP BY mes, tipo, Origen
       ORDER BY mes ASC`,
      [meses]
    );

    const monthly = {};
    for (const row of rows) {
      if (!monthly[row.mes]) {
        monthly[row.mes] = { mes: row.mes, ingresos: 0, egresos: 0, aportes: 0, prestamos_desembolsados: 0, pagos: 0, gastos: 0 };
      }
      const val = Number(row.total);
      if (row.tipo === 'INGRESO') {
        monthly[row.mes].ingresos += val;
        if (row.Origen === 'APORTE') monthly[row.mes].aportes += val;
        if (row.Origen === 'PAGO') monthly[row.mes].pagos += val;
      } else {
        monthly[row.mes].egresos += val;
        if (row.Origen === 'PRESTAMO') monthly[row.mes].prestamos_desembolsados += val;
        if (row.Origen === 'GASTO') monthly[row.mes].gastos += val;
      }
    }

    return Object.values(monthly);
  }

  static async getResumen(fecha_desde, fecha_hasta) {
    let where = 'WHERE 1=1';
    const params = [];

    if (fecha_desde) {
      where += ` AND fecha_movimiento >= ?`;
      params.push(fecha_desde);
    }

    if (fecha_hasta) {
      where += ` AND fecha_movimiento <= ?`;
      params.push(fecha_hasta);
    }

    const [porTipo] = await pool.query(
      `SELECT tipo, COUNT(*) as total, SUM(monto) as suma
       FROM MovimientoCaja ${where}
       GROUP BY tipo`,
      params
    );

    const [porOrigen] = await pool.query(
      `SELECT Origen, tipo, COUNT(*) as total, SUM(monto) as suma
       FROM MovimientoCaja ${where}
       GROUP BY Origen, tipo
       ORDER BY Origen, tipo`,
      params
    );

    const [ingresos] = await pool.query(
      `SELECT SUM(monto) as total FROM MovimientoCaja ${where} AND tipo = 'INGRESO'`,
      params
    );

    const [egresos] = await pool.query(
      `SELECT SUM(monto) as total FROM MovimientoCaja ${where} AND tipo = 'EGRESO'`,
      params
    );

    const [aportes] = await pool.query(
      `SELECT COALESCE(SUM(monto), 0) as total FROM MovimientoCaja ${where} AND Origen = 'APORTE'`,
      params
    );

    const [prestamos] = await pool.query(
      `SELECT COALESCE(SUM(monto), 0) as total FROM MovimientoCaja ${where} AND Origen = 'PRESTAMO'`,
      params
    );

    const [pagos] = await pool.query(
      `SELECT COALESCE(SUM(monto), 0) as total FROM MovimientoCaja ${where} AND Origen = 'PAGO'`,
      params
    );

    const [gastos] = await pool.query(
      `SELECT COALESCE(SUM(monto), 0) as total FROM MovimientoCaja ${where} AND Origen = 'GASTO'`,
      params
    );

    return {
      por_tipo: porTipo,
      por_origen: porOrigen,
      total_ingresos: ingresos[0].total || 0,
      total_egresos: egresos[0].total || 0,
      balance: (ingresos[0].total || 0) - (egresos[0].total || 0),
      aportes: Number(aportes[0].total),
      prestamos: Number(prestamos[0].total),
      pagos: Number(pagos[0].total),
      gastos: Number(gastos[0].total),
    };
  }
}

module.exports = MovimientoCaja;
