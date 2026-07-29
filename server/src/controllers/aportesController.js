const Aporte = require('../models/Aporte');

exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, socio_id = '', periodo = '', mes = '', anio = '', search = '' } = req.query;
    const result = await Aporte.findAll({
      page,
      limit,
      socio_id: socio_id || null,
      periodo: periodo || null,
      mes: mes || null,
      anio: anio || null,
      search: search || null,
    });
    res.json({
      aportes: result.data,
      pagination: {
        page: result.page,
        pages: result.totalPages,
        total: result.total,
      },
    });
  } catch (error) {
    console.error('Error al obtener aportes:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener aportes.' });
  }
};

exports.getById = async (req, res) => {
  try {
    const aporte = await Aporte.findById(req.params.id);
    if (!aporte) {
      return res.status(404).json({ error: 'Aporte no encontrado.' });
    }
    res.json(aporte);
  } catch (error) {
    console.error('Error al obtener aporte:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener aporte.' });
  }
};

exports.create = async (req, res) => {
  try {
    const { Socio_idSocio, Monto, periodo, Fecha_pago, Metodo_pago, Numero_comprobante, Observacion } = req.body;

    if (!Socio_idSocio || !Monto || !periodo) {
      return res.status(400).json({ error: 'Socio, Monto y periodo son requeridos.' });
    }

    const socioCheck = await Aporte.checkSocioActivo(Socio_idSocio);
    if (!socioCheck.exists) {
      return res.status(400).json({ error: 'El socio seleccionado no existe.' });
    }
    if (!socioCheck.activo) {
      return res.status(400).json({ error: 'El socio seleccionado está inactivo.' });
    }

    const aporteId = await Aporte.create({
      Socio_idSocio, Monto, periodo, Fecha_pago, Metodo_pago, Numero_comprobante, Observacion
    }, req.user.id);

    const aporte = await Aporte.findById(aporteId);

    res.status(201).json({ message: 'Aporte registrado exitosamente.', aporte });
  } catch (error) {
    console.error('Error al crear aporte:', error.message, error.stack);
    res.status(500).json({ error: 'Error al registrar aporte.' });
  }
};

exports.update = async (req, res) => {
  try {
    const { Fecha_pago, periodo, Metodo_pago, Numero_comprobante, Monto, Observacion, Socio_idSocio } = req.body;

    const updated = await Aporte.update(req.params.id, {
      Fecha_pago, periodo, Metodo_pago, Numero_comprobante, Monto, Observacion, Socio_idSocio
    });

    if (!updated) {
      return res.status(404).json({ error: 'Aporte no encontrado.' });
    }

    const aporte = await Aporte.findById(req.params.id);
    res.json({ message: 'Aporte actualizado exitosamente.', aporte });
  } catch (error) {
    console.error('Error al actualizar aporte:', error.message, error.stack);
    res.status(500).json({ error: 'Error al actualizar aporte.' });
  }
};

exports.delete = async (req, res) => {
  try {
    const deleted = await Aporte.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Aporte no encontrado.' });
    }
    res.json({ message: 'Aporte eliminado exitosamente.' });
  } catch (error) {
    console.error('Error al eliminar aporte:', error.message, error.stack);
    res.status(500).json({ error: 'Error al eliminar aporte.' });
  }
};

exports.getEstadisticas = async (req, res) => {
  try {
    const { periodo, mes, anio } = req.query;
    const stats = await Aporte.getEstadisticas(periodo || null, mes || null, anio || null);
    res.json(stats);
  } catch (error) {
    console.error('Error al obtener estadísticas:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener estadísticas.' });
  }
};

exports.checkExistente = async (req, res) => {
  try {
    const { socio_id, periodo } = req.query;
    if (!socio_id || !periodo) {
      return res.json({ count: 0 });
    }
    const count = await Aporte.countBySocioAndPeriodo(socio_id, periodo);
    res.json({ count });
  } catch (error) {
    console.error('Error al verificar aportes:', error.message, error.stack);
    res.status(500).json({ error: 'Error al verificar aportes.' });
  }
};

exports.getBySocio = async (req, res) => {
  try {
    const aportes = await Aporte.getBySocio(req.params.socioId);
    res.json(aportes);
  } catch (error) {
    console.error('Error al obtener aportes del socio:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener aportes del socio.' });
  }
};
