const { pool } = require('../config/database');

class Pago {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT pg.*, c.Numero_cuota, c.Total as Cuota_Total, c.Estado as Cuota_Estado,
              p.Numero as Prestamo_Numero, p.Monto as Prestamo_Monto,
              s.Nombres as socio_nombres, s.Apellido_paterno as socio_apellido_paterno,
              s.Apellido_materno as socio_apellido_materno, s.Dni as socio_dni, s.Codigo as socio_codigo
       FROM Pagos pg
       JOIN Cuotas c ON pg.Cuotas_idCuotas = c.idCuotas
       JOIN Prestamo p ON pg.Cuotas_Prestamo_idPrestamo = p.idPrestamo
       JOIN Socio s ON p.Socio_idSocio = s.idSocio
       WHERE pg.idPagos = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, prestamo_id = '', socio_id = '' } = {}) {
    let query = `
      SELECT pg.*, c.Numero_cuota, p.Numero as Prestamo_Numero, s.Nombres as Socio_Nombres, s.Apellido_paterno as Socio_Apellido
      FROM Pagos pg
      JOIN Cuotas c ON pg.Cuotas_idCuotas = c.idCuotas
      JOIN Prestamo p ON pg.Cuotas_Prestamo_idPrestamo = p.idPrestamo
      JOIN Socio s ON p.Socio_idSocio = s.idSocio
      WHERE 1=1
    `;
    const params = [];

    if (prestamo_id) {
      query += ` AND pg.Cuotas_Prestamo_idPrestamo = ?`;
      params.push(prestamo_id);
    }

    if (socio_id) {
      query += ` AND p.Socio_idSocio = ?`;
      params.push(socio_id);
    }

    const countQuery = query.replace(
      /SELECT pg\.\*, c\.Numero_cuota.*FROM/,
      'SELECT COUNT(*) as total FROM'
    );
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const safePage = parseInt(page) || 1;
    const safeLimit = parseInt(limit) || 10;

    query += ` ORDER BY pg.Fecha_pago DESC LIMIT ? OFFSET ?`;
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
      numero_recibo, Fecha_pago, Monto, Metodo_pago, numero_operacion,
      Observacion, Numero_comprobante, Estado, Cuotas_idCuotas, Cuotas_Prestamo_idPrestamo
    } = data;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [cuotaRows] = await connection.query(
        'SELECT Total, Estado FROM Cuotas WHERE idCuotas = ?',
        [Cuotas_idCuotas]
      );
      const cuota = cuotaRows[0];
      const cuotaTotal = cuota ? Number(cuota.Total) : 0;

      const [pagosExistentes] = await connection.query(
        'SELECT COALESCE(SUM(Monto), 0) AS total_pagado FROM Pagos WHERE Cuotas_idCuotas = ? AND Estado = ?',
        [Cuotas_idCuotas, 'REGISTRADO']
      );
      const totalPagado = Number(pagosExistentes[0].total_pagado);
      const nuevoTotalPagado = totalPagado + Number(Monto);

      let nuevoEstado = 'PENDIENTE';
      if (nuevoTotalPagado >= cuotaTotal) {
        nuevoEstado = 'PAGADA';
      } else if (nuevoTotalPagado > 0) {
        nuevoEstado = 'PARCIAL';
      }

      const [result] = await connection.query(
        `INSERT INTO Pagos
          (numero_recibo, Fecha_pago, Monto, Metodo_pago, numero_operacion, Observacion, Numero_comprobante, Estado, Cuotas_idCuotas, Cuotas_Prestamo_idPrestamo, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [numero_recibo, Fecha_pago, Monto, Metodo_pago, numero_operacion || null, Observacion || null, Numero_comprobante || null, Estado || 'REGISTRADO', Cuotas_idCuotas, Cuotas_Prestamo_idPrestamo, usuario_id]
      );

      await connection.query(
        'UPDATE Cuotas SET Estado = ? WHERE idCuotas = ?',
        [nuevoEstado, Cuotas_idCuotas]
      );

      await connection.query(
        'UPDATE Prestamo SET saldo_pendiente = saldo_pendiente - ? WHERE idPrestamo = ?',
        [Monto, Cuotas_Prestamo_idPrestamo]
      );

      const [prestamoRows] = await connection.query(
        'SELECT Numero FROM Prestamo WHERE idPrestamo = ?',
        [Cuotas_Prestamo_idPrestamo]
      );
      const prestamoNumero = prestamoRows.length > 0 ? prestamoRows[0].Numero : Cuotas_Prestamo_idPrestamo;

      const [lastSaldo] = await connection.query(
        'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1'
      );
      const saldoAnterior = lastSaldo.length > 0 ? (parseFloat(lastSaldo[0].SaldoCaja) || 0) : 0;
      const nuevoSaldo = saldoAnterior + Number(Monto);

      await connection.query(
        `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Observacion, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [Fecha_pago, 'INGRESO', 'PAGO', `Pago cuota #${Cuotas_idCuotas} - Préstamo ${prestamoNumero}`, Monto, nuevoSaldo, Observacion || null, usuario_id]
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

  static async update(id, data) {
    const fields = {
      numero_recibo: data.numero_recibo,
      Fecha_pago: data.Fecha_pago,
      Monto: data.Monto,
      Metodo_pago: data.Metodo_pago,
      numero_operacion: data.numero_operacion,
      Observacion: data.Observacion,
      Numero_comprobante: data.Numero_comprobante,
      Estado: data.Estado,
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
      `UPDATE Pagos SET ${setClauses.join(', ')} WHERE idPagos = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id, usuario_id) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [pagoRows] = await connection.query(
        'SELECT * FROM Pagos WHERE idPagos = ? AND Estado = ?',
        [id, 'REGISTRADO']
      );

      if (pagoRows.length === 0) {
        await connection.commit();
        return false;
      }

      const pago = pagoRows[0];

      await connection.query(
        "UPDATE Pagos SET Estado = 'ANULADO' WHERE idPagos = ?",
        [id]
      );

      await connection.query(
        'UPDATE Prestamo SET saldo_pendiente = saldo_pendiente + ? WHERE idPrestamo = ?',
        [pago.Monto, pago.Cuotas_Prestamo_idPrestamo]
      );

      const [otrosPagos] = await connection.query(
        'SELECT COALESCE(SUM(Monto), 0) AS total_pagado FROM Pagos WHERE Cuotas_idCuotas = ? AND Estado = ? AND idPagos != ?',
        [pago.Cuotas_idCuotas, 'REGISTRADO', id]
      );

      const [cuotaRows] = await connection.query(
        'SELECT Total FROM Cuotas WHERE idCuotas = ?',
        [pago.Cuotas_idCuotas]
      );
      const cuotaTotal = cuotaRows.length > 0 ? Number(cuotaRows[0].Total) : 0;
      const totalPagado = Number(otrosPagos[0].total_pagado);

      let nuevoEstado = 'PENDIENTE';
      if (totalPagado >= cuotaTotal) {
        nuevoEstado = 'PAGADA';
      } else if (totalPagado > 0) {
        nuevoEstado = 'PARCIAL';
      }

      await connection.query(
        'UPDATE Cuotas SET Estado = ? WHERE idCuotas = ?',
        [nuevoEstado, pago.Cuotas_idCuotas]
      );

      const [prestamoRows] = await connection.query(
        'SELECT Numero FROM Prestamo WHERE idPrestamo = ?',
        [pago.Cuotas_Prestamo_idPrestamo]
      );
      const prestamoNumero = prestamoRows.length > 0 ? prestamoRows[0].Numero : pago.Cuotas_Prestamo_idPrestamo;

      const [movRows] = await connection.query(
        `SELECT * FROM MovimientoCaja WHERE Origen = 'PAGO' AND concepto LIKE ? ORDER BY idMovimientoCaja DESC LIMIT 1`,
        [`Pago cuota #${pago.Cuotas_idCuotas} - Préstamo ${prestamoNumero}`]
      );

      if (movRows.length > 0) {
        const mov = movRows[0];
        const [lastSaldo] = await connection.query(
          'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1 FOR UPDATE'
        );
        const saldoAnterior = lastSaldo.length > 0 ? (parseFloat(lastSaldo[0].SaldoCaja) || 0) : 0;
        const nuevoSaldo = saldoAnterior - parseFloat(mov.monto);

        const fechaRev = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await connection.query(
          `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Observacion, Usuario_idUsuario)
           VALUES (?, 'EGRESO', 'PAGO', ?, ?, ?, ?, ?)`,
          [fechaRev, `Reversión pago cuota #${pago.Cuotas_idCuotas} - Préstamo ${prestamoNumero}`,
           mov.monto, nuevoSaldo, `Reversión por anulación del pago #${id}`, usuario_id || pago.Usuario_idUsuario]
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

  static async getByPrestamo(prestamo_id) {
    const [rows] = await pool.query(
      `SELECT pg.*, c.Numero_cuota
       FROM Pagos pg
       JOIN Cuotas c ON pg.Cuotas_idCuotas = c.idCuotas
       WHERE pg.Cuotas_Prestamo_idPrestamo = ?
       ORDER BY pg.Fecha_pago DESC`,
      [prestamo_id]
    );
    return rows;
  }
}

module.exports = Pago;
