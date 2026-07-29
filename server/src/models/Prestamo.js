const { pool } = require('../config/database');

const TRANSICIONES_VALIDAS = {
  SOLICITADO: ['APROBADO', 'RECHAZADO'],
  APROBADO: ['DESEMBOLSADO', 'RECHAZADO'],
  DESEMBOLSADO: ['CANCELADO'],
  RECHAZADO: [],
  CANCELADO: [],
};

const MAX_PRESTAMOS_ACTIVOS = 3;
const TASA_MORA_DIARIA = 0.001;

class Prestamo {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT p.*,
        s.Nombres AS socio_nombres, s.Apellido_paterno AS socio_apellido_paterno, s.Apellido_materno AS socio_apellido_materno,
        s.Dni AS socio_dni, s.Codigo AS socio_codigo, s.Estado AS socio_estado,
        u.Nombres AS usuario_nombres, u.Apellido_paterno AS usuario_apellido_paterno, u.Apellido_materno AS usuario_apellido_materno
      FROM Prestamo p
      INNER JOIN Socio s ON p.Socio_idSocio = s.idSocio
      INNER JOIN Usuario u ON p.Usuario_idUsuario = u.idUsuario
      WHERE p.idPrestamo = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, socio_id = null, estado = null, search = null } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (socio_id) {
      where += ' AND p.Socio_idSocio = ?';
      params.push(socio_id);
    }

    if (estado) {
      where += ' AND p.Estado = ?';
      params.push(estado);
    }

    if (search) {
      where += ' AND (p.Numero LIKE ? OR s.Nombres LIKE ? OR s.Apellido_paterno LIKE ? OR s.Apellido_materno LIKE ? OR s.Dni LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }

    const countQuery = `SELECT COUNT(*) AS total FROM Prestamo p INNER JOIN Socio s ON p.Socio_idSocio = s.idSocio ${where}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const dataQuery = `
      SELECT p.*,
        s.Nombres AS socio_nombres, s.Apellido_paterno AS socio_apellido_paterno, s.Apellido_materno AS socio_apellido_materno,
        s.Dni AS socio_dni, s.Codigo AS socio_codigo,
        u.Nombres AS usuario_nombres, u.Apellido_paterno AS usuario_apellido_paterno, u.Apellido_materno AS usuario_apellido_materno
      FROM Prestamo p
      INNER JOIN Socio s ON p.Socio_idSocio = s.idSocio
      INNER JOIN Usuario u ON p.Usuario_idUsuario = u.idUsuario
      ${where}
      ORDER BY p.idPrestamo DESC
      LIMIT ? OFFSET ?`;
    const [rows] = await pool.query(dataQuery, [...params, Number(limit), Number(offset)]);

    return {
      data: rows,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
    };
  }

  static async create(data, usuario_id) {
    const {
      fecha_solicitud, fecha_aprobacion, fecha_desembolso,
      Monto, tasa_interes, numero_cuotas, motivo, Observacion, Socio_idSocio
    } = data;

    const [socioRows] = await pool.query(
      `SELECT idSocio, Estado FROM Socio WHERE idSocio = ?`, [Socio_idSocio]
    );
    if (socioRows.length === 0) {
      throw new Error('El socio seleccionado no existe.');
    }
    if (socioRows[0].Estado !== 'A') {
      throw new Error('El socio seleccionado está inactivo.');
    }

    const [activos] = await pool.query(
      `SELECT COUNT(*) AS total FROM Prestamo WHERE Socio_idSocio = ? AND Estado IN ('SOLICITADO', 'APROBADO', 'DESEMBOLSADO')`,
      [Socio_idSocio]
    );
    if (activos[0].total >= MAX_PRESTAMOS_ACTIVOS) {
      throw new Error(`El socio ya tiene ${activos[0].total} préstamos activos. Máximo permitido: ${MAX_PRESTAMOS_ACTIVOS}.`);
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [lastRow] = await conn.query(
        `SELECT Numero FROM Prestamo ORDER BY idPrestamo DESC LIMIT 1`
      );

      let nextNumero = 'PRE-000001';
      if (lastRow.length > 0) {
        const lastNum = parseInt(lastRow[0].Numero.replace('PRE-', ''), 10);
        nextNumero = `PRE-${String(lastNum + 1).padStart(6, '0')}`;
      }

      const [result] = await conn.query(
        `INSERT INTO Prestamo
          (Numero, fecha_solicitud, fecha_aprobacion, fecha_desembolso,
           Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Observacion, Socio_idSocio, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
         [nextNumero, fecha_solicitud, fecha_aprobacion, fecha_desembolso,
         Monto, tasa_interes, numero_cuotas, Monto, motivo, 'SOLICITADO', Observacion, Socio_idSocio, usuario_id]
      );

      const prestamoId = result.insertId;
      const montoNum = Number(Monto);
      const tasaNum = Number(tasa_interes);
      const cuotasNum = Number(numero_cuotas);
      const capitalCuota = montoNum / cuotasNum;
      const tasaMensual = tasaNum / 100 / 12;

      const fechaBase = fecha_solicitud ? new Date(fecha_solicitud) : new Date();

      for (let i = 1; i <= cuotasNum; i++) {
        const saldoAnterior = montoNum - capitalCuota * (i - 1);
        const interesCuota = saldoAnterior * tasaMensual;
        const totalCuota = capitalCuota + interesCuota;

        const fechaVenc = new Date(fechaBase);
        fechaVenc.setMonth(fechaVenc.getMonth() + i);
        const fechaVencStr = fechaVenc.toISOString().split('T')[0];

        await conn.query(
          `INSERT INTO Cuotas
            (Numero_cuota, Fecha_Vencimiento, Capital, Interes, mora, Total, Saldo_pendiente, Dias_mora, Estado, Prestamo_idPrestamo)
           VALUES (?, ?, ?, ?, 0, ?, ?, 0, 'PENDIENTE', ?)`,
          [i, fechaVencStr, capitalCuota.toFixed(2), interesCuota.toFixed(2),
           totalCuota.toFixed(2), saldoAnterior.toFixed(2), prestamoId]
        );
      }

      await conn.commit();
      return prestamoId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async update(id, data) {
    const fields = {
      fecha_solicitud: data.fecha_solicitud,
      fecha_aprobacion: data.fecha_aprobacion,
      fecha_desembolso: data.fecha_desembolso,
      Monto: data.Monto,
      tasa_interes: data.tasa_interes,
      numero_cuotas: data.numero_cuotas,
      saldo_pendiente: data.saldo_pendiente,
      motivo: data.motivo,
      Estado: data.Estado,
      Observacion: data.Observacion,
      Socio_idSocio: data.Socio_idSocio,
      Usuario_idUsuario: data.Usuario_idUsuario,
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
      `UPDATE Prestamo SET ${setClauses.join(', ')} WHERE idPrestamo = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const prestamo = await this.findById(id);
    if (!prestamo) return { success: false, error: 'Préstamo no encontrado.' };

    if (!['SOLICITADO', 'RECHAZADO'].includes(prestamo.Estado)) {
      return { success: false, error: 'Solo se pueden eliminar préstamos en estado SOLICITADO o RECHAZADO.' };
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        'DELETE FROM Pagos WHERE Cuotas_Prestamo_idPrestamo = ?', [id]
      );
      await conn.query(
        'DELETE FROM Cuotas WHERE Prestamo_idPrestamo = ?', [id]
      );
      const [result] = await conn.query(
        'DELETE FROM Prestamo WHERE idPrestamo = ?', [id]
      );

      await conn.commit();
      return { success: result.affectedRows > 0 };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async cancelar(id, usuario_id) {
    const prestamo = await this.findById(id);
    if (!prestamo) return { success: false, error: 'Préstamo no encontrado.' };

    if (prestamo.Estado !== 'DESEMBOLSADO') {
      return { success: false, error: 'Solo se pueden cancelar préstamos en estado DESEMBOLSADO.' };
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE Prestamo SET Estado = 'CANCELADO', Usuario_idUsuario = ? WHERE idPrestamo = ?`,
        [usuario_id, id]
      );

      const [movRows] = await conn.query(
        `SELECT * FROM MovimientoCaja WHERE Origen = 'PRESTAMO' AND concepto LIKE ? ORDER BY idMovimientoCaja DESC LIMIT 1`,
        [`Desembolso préstamo ${prestamo.Numero}`]
      );

      if (movRows.length > 0) {
        const mov = movRows[0];
        const [lastSaldo] = await conn.query(
          'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1 FOR UPDATE'
        );
        const saldoAnterior = lastSaldo.length > 0 ? (parseFloat(lastSaldo[0].SaldoCaja) || 0) : 0;
        const nuevoSaldo = saldoAnterior + parseFloat(mov.monto);

        const fechaRev = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await conn.query(
          `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Observacion, Usuario_idUsuario)
           VALUES (?, 'INGRESO', 'PRESTAMO', ?, ?, ?, ?, ?)`,
          [fechaRev, `Reversión desembolso préstamo ${prestamo.Numero}`, mov.monto, nuevoSaldo,
           `Reversión por cancelación del préstamo ${prestamo.Numero}`, usuario_id]
        );
      }

      await conn.commit();
      return { success: true };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async updateEstado(id, estado, usuario_id) {
    const prestamo = await this.findById(id);
    if (!prestamo) return { success: false, error: 'Préstamo no encontrado.' };

    const permitidos = TRANSICIONES_VALIDAS[prestamo.Estado] || [];
    if (!permitidos.includes(estado)) {
      return { success: false, error: `No se puede transicionar de ${prestamo.Estado} a ${estado}.` };
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE Prestamo SET Estado = ?, Usuario_idUsuario = ? WHERE idPrestamo = ?`,
        [estado, usuario_id, id]
      );

      await conn.commit();
      return { success: true };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async getEstadisticas({ estado = null, fecha_desde = null, fecha_hasta = null } = {}) {
    let where = 'WHERE 1=1';
    const params = [];

    if (estado) {
      where += ' AND p.Estado = ?';
      params.push(estado);
    }
    if (fecha_desde) {
      where += ' AND p.fecha_solicitud >= ?';
      params.push(fecha_desde);
    }
    if (fecha_hasta) {
      where += ' AND p.fecha_solicitud <= ?';
      params.push(fecha_hasta);
    }

    const [rows] = await pool.query(
      `SELECT
        COUNT(*) AS total_prestamos,
        COALESCE(SUM(CASE WHEN p.Estado NOT IN ('RECHAZADO', 'CANCELADO') THEN p.Monto ELSE 0 END), 0) AS monto_total,
        COALESCE(AVG(CASE WHEN p.Estado NOT IN ('RECHAZADO', 'CANCELADO') THEN p.Monto END), 0) AS promedio_monto,
        COALESCE(SUM(CASE WHEN p.Estado NOT IN ('RECHAZADO', 'CANCELADO') THEN p.saldo_pendiente ELSE 0 END), 0) AS saldo_total_pendiente,
        COUNT(CASE WHEN p.Estado = 'SOLICITADO' THEN 1 END) AS pendientes,
        COUNT(CASE WHEN p.Estado = 'APROBADO' THEN 1 END) AS aprobados,
        COUNT(CASE WHEN p.Estado = 'DESEMBOLSADO' THEN 1 END) AS desembolsados,
        COUNT(CASE WHEN p.Estado = 'CANCELADO' THEN 1 END) AS pagados,
        COUNT(DISTINCT CASE WHEN EXISTS (
          SELECT 1 FROM Cuotas c
          WHERE c.Prestamo_idPrestamo = p.idPrestamo
          AND c.Fecha_Vencimiento < CURDATE()
          AND c.Estado NOT IN ('PAGADA')
        ) THEN p.idPrestamo END) AS en_mora
      FROM Prestamo p ${where}`,
      params
    );
    return {
      ...rows[0],
      prestamos_mora: rows[0].en_mora || 0
    };
  }
}

module.exports = Prestamo;
