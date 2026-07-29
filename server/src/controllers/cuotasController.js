const Cuota = require('../models/Cuota');
const { pool } = require('../config/database');

const cuotasController = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, prestamo_id = '' } = req.query;
      const safePage = parseInt(page) || 1;
      const safeLimit = parseInt(limit) || 10;
      const offset = (safePage - 1) * safeLimit;

      let where = 'WHERE 1=1';
      const params = [];

      if (prestamo_id) {
        where += ' AND c.Prestamo_idPrestamo = ?';
        params.push(prestamo_id);
      }

      const [countResult] = await pool.query(
        `SELECT COUNT(*) as total FROM Cuotas c ${where}`,
        params
      );
      const total = countResult[0].total;

      const [rows] = await pool.query(
        `SELECT c.*, p.Numero as Prestamo_Numero, p.Monto as Prestamo_Monto
         FROM Cuotas c
         JOIN Prestamo p ON c.Prestamo_idPrestamo = p.idPrestamo
         ${where}
         ORDER BY c.Numero_cuota
         LIMIT ? OFFSET ?`,
        [...params, safeLimit, offset]
      );

      res.json({
        data: rows,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const cuota = await Cuota.findById(req.params.id);
      if (!cuota) return res.status(404).json({ error: 'Cuota no encontrada.' });
      res.json(cuota);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const {
        Numero_cuota, Fecha_Vencimiento, Capital, Interes, mora,
        Total, Saldo_pendiente, Dias_mora, Estado, Prestamo_idPrestamo
      } = req.body;

      if (!Numero_cuota || !Fecha_Vencimiento || !Capital || !Interes || !Total || !Prestamo_idPrestamo) {
        return res.status(400).json({ error: 'Campos requeridos faltantes.' });
      }

      const id = await Cuota.create({
        Numero_cuota, Fecha_Vencimiento, Capital, Interes, mora,
        Total, Saldo_pendiente, Dias_mora, Estado, Prestamo_idPrestamo
      });

      res.status(201).json({ message: 'Cuota creada exitosamente.', id });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await Cuota.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Cuota no encontrada.' });
      const cuota = await Cuota.findById(req.params.id);
      res.json({ message: 'Cuota actualizada exitosamente.', cuota });
    } catch (error) {
      next(error);
    }
  },

  async getByPrestamo(req, res, next) {
    try {
      const cuotas = await Cuota.findByPrestamo(req.params.prestamoId);
      res.json(cuotas);
    } catch (error) {
      next(error);
    }
  },

  async getPorVencer(req, res, next) {
    try {
      const dias = parseInt(req.query.dias) || 7;
      const cuotas = await Cuota.getPorVencer(dias);
      const montoTotal = cuotas.reduce((sum, c) => sum + Number(c.Total || 0), 0);
      res.json({ cuotas, cantidad: cuotas.length, monto_total: montoTotal });
    } catch (error) {
      next(error);
    }
  },

  async getNotificaciones(req, res, next) {
    try {
      const [vencidas, porVencer] = await Promise.all([
        Cuota.getCuotasVencidas(),
        Cuota.getPorVencer(parseInt(req.query.dias) || 7),
      ]);
      res.json({
        vencidas: vencidas.map(c => ({
          id: c.idCuotas,
          socio: `${c.socio_nombres} ${c.socio_apellido_paterno}`,
          prestamo: c.Prestamo_Numero,
          cuota: c.Numero_cuota,
          monto: Number(c.Total),
          fecha_vencimiento: c.Fecha_Vencimiento,
          dias_mora: c.dias_mora_calculada,
          mora: Number(c.mora_calculada),
          tipo: 'VENCIDA',
        })),
        por_vencer: porVencer.map(c => ({
          id: c.idCuotas,
          socio: `${c.socio_nombres} ${c.socio_apellido_paterno}`,
          prestamo: c.Prestamo_Numero,
          cuota: c.Numero_cuota,
          monto: Number(c.Total),
          fecha_vencimiento: c.Fecha_Vencimiento,
          dias_restantes: Math.ceil((new Date(c.Fecha_Vencimiento) - new Date()) / 86400000),
          tipo: 'POR_VENCER',
        })),
        total: vencidas.length + porVencer.length,
        total_vencidas: vencidas.length,
        total_por_vencer: porVencer.length,
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = cuotasController;
