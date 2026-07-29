const { pool } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Miembro {
  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT m.*, u.email, u.username, u.ultimo_acceso 
       FROM miembros m 
       LEFT JOIN usuarios u ON m.usuario_id = u.id 
       WHERE m.id = ?`, 
      [id]
    );
    return rows[0];
  }

  static async findByNumero(numeroMiembro) {
    const [rows] = await pool.query('SELECT * FROM miembros WHERE numero_miembro = ?', [numeroMiembro]);
    return rows[0];
  }

  static async findAll({ page = 1, limit = 10, search = '', estado = '' }) {
    let query = `
      SELECT m.*, u.email, u.username, u.ultimo_acceso 
      FROM miembros m 
      LEFT JOIN usuarios u ON m.usuario_id = u.id 
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (m.nombre LIKE ? OR m.apellido LIKE ? OR m.numero_miembro LIKE ? OR m.cedula LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (estado) {
      query += ` AND m.estado = ?`;
      params.push(estado);
    }

    const countQuery = query.replace('SELECT m.*, u.email, u.username, u.ultimo_acceso', 'SELECT COUNT(*) as total');
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    query += ` ORDER BY m.creado_en DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const [rows] = await pool.query(query, params);

    return {
      miembros: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async create({ cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil, telefono, direccion, ciudad, ocupacion, salario_mensual, usuario_id }) {
    const id = uuidv4();
    
    const [lastMiembro] = await pool.query("SELECT numero_miembro FROM miembros ORDER BY CAST(SUBSTRING(numero_miembro, 6) AS UNSIGNED) DESC LIMIT 1");
    let nextNumber = 1;
    if (lastMiembro.length > 0) {
      const lastNum = parseInt(lastMiembro[0].numero_miembro.replace('MIEM-', ''));
      nextNumber = lastNum + 1;
    }
    const numeroMiembro = `MIEM-${String(nextNumber).padStart(6, '0')}`;

    await pool.query(
      `INSERT INTO miembros (id, numero_miembro, usuario_id, cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil, telefono, direccion, ciudad, ocupacion, salario_mensual, estado) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, numeroMiembro, usuario_id || null, cedula, nombre, apellido, fecha_nacimiento || null, genero || null, estado_civil || null, telefono || null, direccion || null, ciudad || null, ocupacion || null, salario_mensual || null, 'activo']
    );

    return this.findById(id);
  }

  static async update(id, { cedula, nombre, apellido, fecha_nacimiento, genero, estado_civil, telefono, direccion, ciudad, ocupacion, salario_mensual, estado, observaciones }) {
    const toNull = (v) => (v === '' || v === undefined ? null : v);
    await pool.query(
      `UPDATE miembros SET 
        cedula = COALESCE(?, cedula),
        nombre = COALESCE(?, nombre),
        apellido = COALESCE(?, apellido),
        fecha_nacimiento = COALESCE(?, fecha_nacimiento),
        genero = COALESCE(?, genero),
        estado_civil = COALESCE(?, estado_civil),
        telefono = COALESCE(?, telefono),
        direccion = COALESCE(?, direccion),
        ciudad = COALESCE(?, ciudad),
        ocupacion = COALESCE(?, ocupacion),
        salario_mensual = COALESCE(?, salario_mensual),
        estado = COALESCE(?, estado),
        observaciones = COALESCE(?, observaciones)
      WHERE id = ?`,
      [cedula, nombre, apellido, toNull(fecha_nacimiento), toNull(genero), toNull(estado_civil), toNull(telefono), toNull(direccion), toNull(ciudad), toNull(ocupacion), toNull(salario_mensual), toNull(estado), toNull(observaciones), id]
    );

    return this.findById(id);
  }

  static async delete(id) {
    const [result] = await pool.query('DELETE FROM miembros WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  static async getEstadisticas() {
    const [total] = await pool.query('SELECT COUNT(*) as total FROM miembros');
    const [activos] = await pool.query("SELECT COUNT(*) as total FROM miembros WHERE estado = 'activo'");
    const [inactivos] = await pool.query("SELECT COUNT(*) as total FROM miembros WHERE estado = 'inactivo'");
    const [suspendidos] = await pool.query("SELECT COUNT(*) as total FROM miembros WHERE estado = 'suspendido'");

    return {
      total: total[0].total,
      activos: activos[0].total,
      inactivos: inactivos[0].total,
      suspendidos: suspendidos[0].total
    };
  }
}

module.exports = Miembro;
