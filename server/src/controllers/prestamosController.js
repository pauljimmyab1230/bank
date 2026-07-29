const Prestamo = require('../models/Prestamo');
const MovimientoCaja = require('../models/MovimientoCaja');

exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, socio_id = '', estado = '', search = '' } = req.query;
    const result = await Prestamo.findAll({
      page,
      limit,
      socio_id: socio_id || null,
      estado: estado || null,
      search: search || null,
    });
    res.json({
      prestamos: result.data,
      pagination: {
        page: result.page,
        pages: result.totalPages,
        total: result.total,
      },
    });
  } catch (error) {
    console.error('Error al obtener préstamos:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener préstamos.' });
  }
};

exports.getById = async (req, res) => {
  try {
    const prestamo = await Prestamo.findById(req.params.id);
    if (!prestamo) {
      return res.status(404).json({ error: 'Préstamo no encontrado.' });
    }
    res.json(prestamo);
  } catch (error) {
    console.error('Error al obtener préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener préstamo.' });
  }
};

exports.create = async (req, res) => {
  try {
    const { Socio_idSocio, Monto, tasa_interes, numero_cuotas, motivo, Observacion, fecha_solicitud, fecha_aprobacion, fecha_desembolso } = req.body;

    if (!Socio_idSocio) {
      return res.status(400).json({ error: 'El socio es requerido.' });
    }
    if (!Monto || Number(Monto) <= 0) {
      return res.status(400).json({ error: 'El monto debe ser mayor a 0.' });
    }
    if (!tasa_interes || Number(tasa_interes) <= 0) {
      return res.status(400).json({ error: 'La tasa de interés debe ser mayor a 0.' });
    }
    if (!numero_cuotas || Number(numero_cuotas) <= 0) {
      return res.status(400).json({ error: 'El número de cuotas debe ser mayor a 0.' });
    }

    const prestamoId = await Prestamo.create({
      Socio_idSocio, Monto, tasa_interes, numero_cuotas, motivo, Observacion,
      fecha_solicitud, fecha_aprobacion, fecha_desembolso
    }, req.user.id);

    res.status(201).json({ message: 'Solicitud de préstamo creada.', id: prestamoId });
  } catch (error) {
    console.error('Error al crear préstamo:', error.message, error.stack);
    res.status(400).json({ error: error.message || 'Error al crear préstamo.' });
  }
};

exports.update = async (req, res) => {
  try {
    const {
      fecha_solicitud, fecha_aprobacion, fecha_desembolso,
      Monto, tasa_interes, numero_cuotas, saldo_pendiente,
      motivo, Estado, Observacion, Socio_idSocio
    } = req.body;

    const updated = await Prestamo.update(req.params.id, {
      fecha_solicitud, fecha_aprobacion, fecha_desembolso,
      Monto, tasa_interes, numero_cuotas, saldo_pendiente,
      motivo, Estado, Observacion, Socio_idSocio
    });

    if (!updated) {
      return res.status(404).json({ error: 'Préstamo no encontrado.' });
    }

    res.json({ message: 'Préstamo actualizado exitosamente.' });
  } catch (error) {
    console.error('Error al actualizar préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al actualizar préstamo.' });
  }
};

exports.delete = async (req, res) => {
  try {
    const result = await Prestamo.delete(req.params.id);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.json({ message: 'Préstamo eliminado exitosamente.' });
  } catch (error) {
    console.error('Error al eliminar préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al eliminar préstamo.' });
  }
};

exports.cancelar = async (req, res) => {
  try {
    const result = await Prestamo.cancelar(req.params.id, req.user.id);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.json({ message: 'Préstamo cancelado exitosamente.' });
  } catch (error) {
    console.error('Error al cancelar préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al cancelar préstamo.' });
  }
};

exports.updateEstado = async (req, res) => {
  try {
    const { Estado } = req.body;

    if (!Estado) {
      return res.status(400).json({ error: 'El estado es requerido.' });
    }

    const result = await Prestamo.updateEstado(req.params.id, Estado, req.user.id);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({ message: `Préstamo actualizado a estado ${Estado}.` });
  } catch (error) {
    console.error('Error al actualizar estado:', error.message, error.stack);
    res.status(500).json({ error: 'Error al actualizar estado del préstamo.' });
  }
};

exports.getEstadisticas = async (req, res) => {
  try {
    const { estado, fecha_desde, fecha_hasta } = req.query;
    const stats = await Prestamo.getEstadisticas({ estado, fecha_desde, fecha_hasta });
    res.json({
      total_prestamos: stats.total_prestamos || 0,
      prestamos_activos: (stats.aprobados || 0) + (stats.desembolsados || 0),
      saldo_pendiente: stats.saldo_total_pendiente || 0,
      prestamos_mora: stats.prestamos_mora || 0,
      monto_total: stats.monto_total || 0,
      promedio_monto: stats.promedio_monto || 0,
      pendientes: stats.pendientes || 0,
      aprobados: stats.aprobados || 0,
      desembolsados: stats.desembolsados || 0,
      pagados: stats.pagados || 0,
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener estadísticas.' });
  }
};

exports.aprobar = async (req, res) => {
  try {
    const result = await Prestamo.updateEstado(req.params.id, 'APROBADO', req.user.id);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({ message: 'Préstamo aprobado exitosamente.' });
  } catch (error) {
    console.error('Error al aprobar préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al aprobar préstamo.' });
  }
};

exports.desembolsar = async (req, res) => {
  try {
    const prestamo = await Prestamo.findById(req.params.id);
    if (!prestamo) {
      return res.status(404).json({ error: 'Préstamo no encontrado.' });
    }

    const result = await Prestamo.updateEstado(req.params.id, 'DESEMBOLSADO', req.user.id);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    await MovimientoCaja.create({
      fecha_movimiento: new Date(),
      tipo: 'EGRESO',
      Origen: 'PRESTAMO',
      concepto: `Desembolso préstamo ${prestamo.Numero}`,
      monto: prestamo.Monto,
      Observacion: null,
    }, req.user.id);

    res.json({ message: 'Préstamo desembolsado exitosamente.' });
  } catch (error) {
    console.error('Error al desembolsar préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al desembolsar préstamo.' });
  }
};

exports.rechazar = async (req, res) => {
  try {
    const result = await Prestamo.updateEstado(req.params.id, 'RECHAZADO', req.user.id);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({ message: 'Préstamo rechazado.' });
  } catch (error) {
    console.error('Error al rechazar préstamo:', error.message, error.stack);
    res.status(500).json({ error: 'Error al rechazar préstamo.' });
  }
};
