const { pool } = require('../config/database');

class Configuracion {
  static async getAll() {
    const [rows] = await pool.query(
      `SELECT * FROM Configuracion LIMIT 1`
    );
    return rows[0] || null;
  }

  static async getByClave(clave) {
    const [rows] = await pool.query(
      `SELECT * FROM Configuracion WHERE ?? = ?`,
      [clave, 1]
    );
    return rows[0] || null;
  }

  static async update(data) {
    const fields = {
      Nombre_banquito: data.Nombre_banquito,
      RUC: data.RUC,
      Direccion: data.Direccion,
      Telefono: data.Telefono,
      Correo: data.Correo,
      Logo: data.Logo,
      Moneda: data.Moneda,
      Tasa_interes_default: data.Tasa_interes_default,
      Aporte_minimo: data.Aporte_minimo,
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

    const [result] = await pool.query(
      `UPDATE Configuracion SET ${setClauses.join(', ')} WHERE idConfiguracion = 1`,
      values
    );

    return result.affectedRows > 0;
  }

  static async getValue(clave) {
    const [rows] = await pool.query(
      `SELECT ?? AS valor FROM Configuracion WHERE idConfiguracion = 1`,
      [clave]
    );
    return rows[0] ? rows[0].valor : null;
  }
}

module.exports = Configuracion;
