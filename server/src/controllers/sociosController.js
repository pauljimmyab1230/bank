const Socio = require('../models/Socio');

const VALID_ESTADOS = ['A', 'I', 'R', 'S'];

exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', estado = '' } = req.query;
    const result = await Socio.findAll({ page, limit, search, estado: estado || null });
    res.json({
      socios: result.data,
      pagination: {
        page: result.page,
        pages: result.totalPages,
        total: result.total,
      },
    });
  } catch (error) {
    console.error('Error al obtener socios:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener socios.' });
  }
};

exports.getById = async (req, res) => {
  try {
    const socio = await Socio.findById(req.params.id);
    if (!socio) {
      return res.status(404).json({ error: 'Socio no encontrado.' });
    }
    res.json(socio);
  } catch (error) {
    console.error('Error al obtener socio:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener socio.' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
      Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil
    } = req.body;

    if (!Dni || !Nombres || !Apellido_paterno) {
      return res.status(400).json({ error: 'DNI, Nombres y Apellido paterno son requeridos.' });
    }

    if (Estado && !VALID_ESTADOS.includes(Estado)) {
      return res.status(400).json({ error: `Estado inválido. Valores permitidos: ${VALID_ESTADOS.join(', ')}` });
    }

    const finalCodigo = Codigo || await Socio.getNextCodigo();

    const socio = await Socio.create({
      Codigo: finalCodigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
      Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil
    });

    res.status(201).json({ message: 'Socio creado exitosamente.', socio });
  } catch (error) {
    console.error('Error al crear socio:', error.message, error.stack);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un socio con ese DNI.' });
    }
    res.status(500).json({ error: 'Error al crear socio.' });
  }
};

exports.update = async (req, res) => {
  try {
    const {
      Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
      Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil
    } = req.body;

    if (Dni !== undefined && Dni !== null && Dni !== '' && String(Dni).length !== 8) {
      return res.status(400).json({ error: 'DNI debe tener exactamente 8 caracteres.' });
    }
    if (Nombres !== undefined && Nombres !== null && String(Nombres).trim() === '') {
      return res.status(400).json({ error: 'Nombres no puede estar vacío.' });
    }
    if (Apellido_paterno !== undefined && Apellido_paterno !== null && String(Apellido_paterno).trim() === '') {
      return res.status(400).json({ error: 'Apellido paterno no puede estar vacío.' });
    }
    if (Estado !== undefined && Estado !== null && !VALID_ESTADOS.includes(Estado)) {
      return res.status(400).json({ error: `Estado inválido. Valores permitidos: ${VALID_ESTADOS.join(', ')}` });
    }

    const updated = await Socio.update(req.params.id, {
      Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno,
      Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil
    });

    if (!updated) {
      return res.status(404).json({ error: 'Socio no encontrado.' });
    }

    res.json({ message: 'Socio actualizado exitosamente.' });
  } catch (error) {
    console.error('Error al actualizar socio:', error.message, error.stack);
    res.status(500).json({ error: 'Error al actualizar socio.' });
  }
};

exports.delete = async (req, res) => {
  try {
    const socio = await Socio.findById(req.params.id);
    if (!socio) {
      return res.status(404).json({ error: 'Socio no encontrado.' });
    }

    if (socio.Estado === 'R') {
      return res.status(400).json({ error: 'El socio ya está retirado.' });
    }

    const updated = await Socio.delete(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: 'Socio no encontrado.' });
    }
    res.json({ message: 'Socio retirado exitosamente.' });
  } catch (error) {
    console.error('Error al eliminar socio:', error.message, error.stack);
    res.status(500).json({ error: 'Error al eliminar socio.' });
  }
};

exports.getEstadisticas = async (req, res) => {
  try {
    const rows = await Socio.getEstadisticas();
    let total = 0;
    const porEstado = { A: 0, I: 0, R: 0, S: 0 };
    for (const row of rows) {
      total += row.total;
      if (porEstado[row.Estado] !== undefined) porEstado[row.Estado] = row.total;
    }
    res.json({
      total,
      activos: porEstado.A,
      inactivos: porEstado.I,
      retirados: porEstado.R,
      suspendidos: porEstado.S,
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error.message, error.stack);
    res.status(500).json({ error: 'Error al obtener estadísticas.' });
  }
};
