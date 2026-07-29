const { pool } = require('../config/database');

class Aporte {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT a.*,
        s.Nombres AS socio_nombres, s.Apellido_paterno AS socio_apellido_paterno, s.Apellido_materno AS socio_apellido_materno,
        s.Dni AS socio_dni, s.Codigo AS socio_codigo,
        u.Nombres AS usuario_nombres, u.Apellido_paterno AS usuario_apellido_paterno, u.Apellido_materno AS usuario_apellido_materno
      FROM Aporte a
      INNER JOIN Socio s ON a.Socio_idSocio = s.idSocio
      INNER JOIN Usuario u ON a.Usuario_idUsuario = u.idUsuario
      WHERE a.idAporte = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, socio_id = null, periodo = null, mes = null, anio = null, search = null } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (socio_id) {
      where += ' AND a.Socio_idSocio = ?';
      params.push(socio_id);
    }

    if (periodo) {
      where += ' AND a.periodo = ?';
      params.push(periodo);
    } else {
      if (anio && mes) {
        where += ' AND a.periodo = ?';
        params.push(`${anio}-${mes}`);
      } else if (anio) {
        where += ' AND a.periodo LIKE ?';
        params.push(`${anio}-%`);
      } else if (mes) {
        where += ' AND a.periodo LIKE ?';
        params.push(`%-${mes}`);
      }
    }

    if (search) {
      where += ' AND (s.Nombres LIKE ? OR s.Apellido_paterno LIKE ? OR s.Apellido_materno LIKE ? OR s.Dni LIKE ? OR s.Codigo LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }

    const countQuery = `SELECT COUNT(*) AS total FROM Aporte a INNER JOIN Socio s ON a.Socio_idSocio = s.idSocio ${where}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    const dataQuery = `
      SELECT a.*,
        s.Nombres AS socio_nombres, s.Apellido_paterno AS socio_apellido_paterno, s.Apellido_materno AS socio_apellido_materno,
        s.Dni AS socio_dni, s.Codigo AS socio_codigo,
        u.Nombres AS usuario_nombres, u.Apellido_paterno AS usuario_apellido_paterno, u.Apellido_materno AS usuario_apellido_materno
      FROM Aporte a
      INNER JOIN Socio s ON a.Socio_idSocio = s.idSocio
      INNER JOIN Usuario u ON a.Usuario_idUsuario = u.idUsuario
      ${where}
      ORDER BY a.idAporte DESC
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
      Fecha_pago, periodo, Metodo_pago, Numero_comprobante,
      Monto, Observacion, Socio_idSocio
    } = data;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [aporteResult] = await connection.query(
        `INSERT INTO Aporte
          (Fecha_pago, periodo, Metodo_pago, Numero_comprobante, Monto, Observacion, Socio_idSocio, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [Fecha_pago, periodo, Metodo_pago, Numero_comprobante, Monto, Observacion, Socio_idSocio, usuario_id]
      );
      const aporteId = aporteResult.insertId;

      const fechaMov = Fecha_pago
        ? (Fecha_pago.includes(' ') ? Fecha_pago : `${Fecha_pago} 00:00:00`)
        : new Date().toISOString().slice(0, 19).replace('T', ' ');

      const [lastSaldo] = await connection.query(
        'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1 FOR UPDATE'
      );
      const saldoAnterior = lastSaldo.length > 0 ? (parseFloat(lastSaldo[0].SaldoCaja) || 0) : 0;
      const montoNum = parseFloat(Monto);
      const nuevoSaldo = saldoAnterior + montoNum;

      await connection.query(
        `INSERT INTO MovimientoCaja
          (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Observacion, Usuario_idUsuario)
         VALUES (?, 'INGRESO', 'APORTE', ?, ?, ?, ?, ?)`,
        [fechaMov, `Aporte #${aporteId} - Periodo ${periodo}`, montoNum, nuevoSaldo, Observacion || null, usuario_id]
      );

      await connection.commit();
      return aporteId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async update(id, data) {
    const aporte = await this.findById(id);
    if (!aporte) return false;

    const oldMonto = parseFloat(aporte.Monto);
    const newMonto = data.Monto !== undefined ? parseFloat(data.Monto) : oldMonto;
    const montoChanged = data.Monto !== undefined && !isNaN(newMonto) && newMonto !== oldMonto;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const fields = {
        Fecha_pago: data.Fecha_pago,
        periodo: data.periodo,
        Metodo_pago: data.Metodo_pago,
        Numero_comprobante: data.Numero_comprobante,
        Monto: data.Monto,
        Observacion: data.Observacion,
        Socio_idSocio: data.Socio_idSocio,
      };

      const setClauses = [];
      const values = [];
      for (const [key, value] of Object.entries(fields)) {
        if (value !== undefined) {
          setClauses.push(`${key} = COALESCE(?, ${key})`);
          values.push(value);
        }
      }

      if (setClauses.length > 0) {
        values.push(id);
        await connection.query(`UPDATE Aporte SET ${setClauses.join(', ')} WHERE idAporte = ?`, values);
      }

      if (montoChanged) {
        const mov = await this._findMovimientoCajaByAporte(connection, id);
        if (mov) {
          await connection.query(
            `UPDATE MovimientoCaja SET monto = ?, concepto = ? WHERE idMovimientoCaja = ?`,
            [newMonto, `Aporte #${id} - Periodo ${data.periodo || aporte.periodo}`, mov.idMovimientoCaja]
          );
          await this._recalcularSaldosDesde(connection, mov.idMovimientoCaja);
        }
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

  static async delete(id) {
    const aporte = await this.findById(id);
    if (!aporte) return false;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const mov = await this._findMovimientoCajaByAporte(connection, id);
      if (mov) {
        const [lastSaldo] = await connection.query(
          'SELECT SaldoCaja FROM MovimientoCaja ORDER BY idMovimientoCaja DESC LIMIT 1 FOR UPDATE'
        );
        const saldoAnterior = lastSaldo.length > 0 ? (parseFloat(lastSaldo[0].SaldoCaja) || 0) : 0;
        const nuevoSaldo = saldoAnterior - parseFloat(mov.monto);

        const fechaRev = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await connection.query(
          `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Observacion, Usuario_idUsuario)
           VALUES (?, 'EGRESO', 'APORTE', ?, ?, ?, ?, ?)`,
          [fechaRev, `Reversión aporte #${id} - Periodo ${aporte.periodo}`, mov.monto, nuevoSaldo,
           `Reversión por eliminación del aporte #${id}`, aporte.Usuario_idUsuario]
        );
      }

      const [result] = await connection.query('DELETE FROM Aporte WHERE idAporte = ?', [id]);

      await connection.commit();
      return result.affectedRows > 0;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async _findMovimientoCajaByAporte(connection, aporteId) {
    let [rows] = await connection.query(
      `SELECT * FROM MovimientoCaja WHERE Origen = 'APORTE' AND concepto LIKE ? ORDER BY idMovimientoCaja DESC LIMIT 1`,
      [`Aporte #${aporteId} - %`]
    );
    if (rows.length > 0) return rows[0];

    const aporte = await this.findById(aporteId);
    if (!aporte) return null;

    [rows] = await connection.query(
      `SELECT * FROM MovimientoCaja WHERE Origen = 'APORTE' AND concepto LIKE ? AND monto = ? ORDER BY idMovimientoCaja DESC LIMIT 1`,
      [`%Aporte periodo ${aporte.periodo}%`, aporte.Monto]
    );
    return rows[0] || null;
  }

  static async _recalcularSaldosDesde(connection, desdeMovimientoId) {
    const [prev] = await connection.query(
      'SELECT SaldoCaja FROM MovimientoCaja WHERE idMovimientoCaja < ? ORDER BY idMovimientoCaja DESC LIMIT 1',
      [desdeMovimientoId]
    );
    let saldo = prev.length > 0 ? (parseFloat(prev[0].SaldoCaja) || 0) : 0;

    const [entries] = await connection.query(
      'SELECT idMovimientoCaja, tipo, monto FROM MovimientoCaja WHERE idMovimientoCaja >= ? ORDER BY idMovimientoCaja ASC',
      [desdeMovimientoId]
    );

    for (const entry of entries) {
      saldo = entry.tipo === 'INGRESO'
        ? saldo + parseFloat(entry.monto)
        : saldo - parseFloat(entry.monto);
      await connection.query(
        'UPDATE MovimientoCaja SET SaldoCaja = ? WHERE idMovimientoCaja = ?',
        [saldo, entry.idMovimientoCaja]
      );
    }
  }

  static async checkSocioActivo(socioId) {
    const [rows] = await pool.query(
      `SELECT idSocio, Estado FROM Socio WHERE idSocio = ?`,
      [socioId]
    );
    if (rows.length === 0) return { exists: false };
    return { exists: true, activo: rows[0].Estado === 'A' };
  }

  static async countBySocioAndPeriodo(socioId, periodo) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS total FROM Aporte WHERE Socio_idSocio = ? AND periodo = ?`,
      [socioId, periodo]
    );
    return rows[0].total;
  }

  static async getEstadisticas(periodo, mes, anio) {
    let where = '';
    const params = [];

    if (periodo) {
      where = 'WHERE a.periodo = ?';
      params.push(periodo);
    } else {
      if (anio && mes) {
        where = 'WHERE a.periodo = ?';
        params.push(`${anio}-${mes}`);
      } else if (anio) {
        where = 'WHERE a.periodo LIKE ?';
        params.push(`${anio}-%`);
      } else if (mes) {
        where = 'WHERE a.periodo LIKE ?';
        params.push(`%-${mes}`);
      }
    }

    const [basic] = await pool.query(
      `SELECT
        COUNT(*) AS total_aportes,
        COALESCE(SUM(a.Monto), 0) AS monto_total,
        COALESCE(AVG(a.Monto), 0) AS promedio_monto,
        COALESCE(MIN(a.Monto), 0) AS minimo_monto,
        COALESCE(MAX(a.Monto), 0) AS maximo_monto,
        COUNT(DISTINCT a.Socio_idSocio) AS socios_con_aporte
      FROM Aporte a ${where}`,
      params
    );

    const [totalSocios] = await pool.query(
      `SELECT COUNT(*) AS total FROM Socio WHERE Estado = 'A'`
    );
    const totalSociosActivos = totalSocios[0].total;
    const sociosConAporte = basic[0].socios_con_aporte || 0;
    const sociosPendientes = Math.max(0, totalSociosActivos - sociosConAporte);
    const porcentajeCobro = totalSociosActivos > 0
      ? Math.round((sociosConAporte / totalSociosActivos) * 100)
      : 0;

    return {
      ...basic[0],
      socios_pendientes: sociosPendientes,
      porcentaje_cobro: porcentajeCobro,
    };
  }

  static async getBySocio(socio_id) {
    const [rows] = await pool.query(
      `SELECT a.*,
        u.Nombres AS usuario_nombres, u.Apellido_paterno AS usuario_apellido_paterno, u.Apellido_materno AS usuario_apellido_materno
      FROM Aporte a
      INNER JOIN Usuario u ON a.Usuario_idUsuario = u.idUsuario
      WHERE a.Socio_idSocio = ?
      ORDER BY a.Fecha_pago DESC`,
      [socio_id]
    );
    return rows;
  }
}

module.exports = Aporte;
