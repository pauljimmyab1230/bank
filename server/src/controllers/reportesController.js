const Reporte = require('../models/Reporte');

exports.resumenAportes = async (req, res) => {
  try {
    const { mes } = req.query;
    const data = await Reporte.resumenAportes(mes);
    res.json(data);
  } catch (error) {
    console.error('Error en resumen de aportes:', error.message, error.stack);
    res.status(500).json({ error: 'Error al generar reporte.' });
  }
};

exports.estadoCuenta = async (req, res) => {
  try {
    const socioId = req.query.miembroId || req.query.miembro_id;
    if (!socioId) {
      return res.status(400).json({ error: 'Se requiere miembroId.' });
    }
    const data = await Reporte.estadoCuenta(socioId);
    if (!data) {
      return res.status(404).json({ error: 'Miembro no encontrado.' });
    }
    res.json(data);
  } catch (error) {
    console.error('Error en estado de cuenta:', error.message, error.stack);
    res.status(500).json({ error: 'Error al generar reporte.' });
  }
};

exports.prestamosConSaldo = async (req, res) => {
  try {
    const data = await Reporte.prestamosConSaldo();
    res.json(data);
  } catch (error) {
    console.error('Error en reporte de préstamos:', error.message, error.stack);
    res.status(500).json({ error: 'Error al generar reporte.' });
  }
};

exports.resumenFinanciero = async (req, res) => {
  try {
    const data = await Reporte.resumenFinanciero();
    res.json(data);
  } catch (error) {
    console.error('Error en resumen financiero:', error.message, error.stack);
    res.status(500).json({ error: 'Error al generar reporte.' });
  }
};
