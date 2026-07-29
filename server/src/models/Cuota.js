const { pool } = require('../config/database');

const TASA_MORA_DIARIA = 0.001;

class Cuota {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT c.*, p.Numero as Prestamo_Numero, p.Monto as Prestamo_Monto
       FROM Cuotas c
       JOIN Prestamo p ON c.Prestamo_idPrestamo = p.idPrestamo
       WHERE c.idCuotas = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async findByPrestamo(prestamo_id) {
    const [rows] = await pool.query(
      `SELECT c.*,
        CASE
          WHEN c.Estado != 'PAGADA' AND c.Fecha_Vencimiento < CURDATE()
          THEN DATEDIFF(CURDATE(), c.Fecha_Vencimiento)
          ELSE 0
        END AS dias_mora_calculada,
        CASE
          WHEN c.Estado != 'PAGADA' AND c.Fecha_Vencimiento < CURDATE()
          THEN ROUND(c.Total * ${TASA_MORA_DIARIA} * DATEDIFF(CURDATE(), c.Fecha_Vencimiento), 2)
          ELSE 0
        END AS mora_calculada
       FROM Cuotas c
       WHERE c.Prestamo_idPrestamo = ?
       ORDER BY c.Numero_cuota`,
      [prestamo_id]
    );
    return rows;
  }

  static async create(data) {
    const {
      Numero_cuota, Fecha_Vencimiento, Capital, Interes, mora,
      Total, Saldo_pendiente, Dias_mora, Estado, Prestamo_idPrestamo
    } = data;

    const [result] = await pool.query(
      `INSERT INTO Cuotas
        (Numero_cuota, Fecha_Vencimiento, Capital, Interes, mora, Total, Saldo_pendiente, Dias_mora, Estado, Prestamo_idPrestamo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [Numero_cuota, Fecha_Vencimiento, Capital, Interes, mora || 0, Total, Saldo_pendiente, Dias_mora || 0, Estado || 'PENDIENTE', Prestamo_idPrestamo]
    );

    return result.insertId;
  }

  static async update(id, data) {
    const fields = {
      Numero_cuota: data.Numero_cuota,
      Fecha_Vencimiento: data.Fecha_Vencimiento,
      Capital: data.Capital,
      Interes: data.Interes,
      mora: data.mora,
      Total: data.Total,
      Saldo_pendiente: data.Saldo_pendiente,
      Dias_mora: data.Dias_mora,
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
      `UPDATE Cuotas SET ${setClauses.join(', ')} WHERE idCuotas = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  static async updateEstado(id, estado) {
    const [result] = await pool.query(
      'UPDATE Cuotas SET Estado = ? WHERE idCuotas = ?',
      [estado, id]
    );
    return result.affectedRows > 0;
  }

  static async getCuotasVencidas() {
    const [rows] = await pool.query(
      `SELECT c.*, p.Numero as Prestamo_Numero, p.Monto as Prestamo_Monto,
        s.Nombres as socio_nombres, s.Apellido_paterno as socio_apellido_paterno,
        DATEDIFF(CURDATE(), c.Fecha_Vencimiento) AS dias_mora_calculada,
        ROUND(c.Total * ${TASA_MORA_DIARIA} * DATEDIFF(CURDATE(), c.Fecha_Vencimiento), 2) AS mora_calculada
       FROM Cuotas c
       JOIN Prestamo p ON c.Prestamo_idPrestamo = p.idPrestamo
       JOIN Socio s ON p.Socio_idSocio = s.idSocio
       WHERE c.Estado != 'PAGADA' AND c.Fecha_Vencimiento < CURDATE()`
    );
    return rows;
  }

  static async getPorVencer(dias = 7) {
    const [rows] = await pool.query(
      `SELECT c.*, p.Numero as Prestamo_Numero, p.Monto as Prestamo_Monto,
              s.Nombres as socio_nombres, s.Apellido_paterno as socio_apellido_paterno
       FROM Cuotas c
       JOIN Prestamo p ON c.Prestamo_idPrestamo = p.idPrestamo
       JOIN Socio s ON p.Socio_idSocio = s.idSocio
       WHERE c.Estado != 'PAGADA'
         AND c.Fecha_Vencimiento >= CURDATE()
         AND c.Fecha_Vencimiento <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
       ORDER BY c.Fecha_Vencimiento ASC`,
      [dias]
    );
    return rows;
  }
}

module.exports = Cuota;
