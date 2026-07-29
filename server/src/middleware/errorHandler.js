const errorHandler = (err, req, res, next) => {
  console.error('[ERROR HANDLER]', err.message);
  console.error('[ERROR HANDLER]', err.stack);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Registro duplicado.' });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Referencia no válida.' });
  }

  const detail = process.env.NODE_ENV === 'production' ? undefined : err.message;
  res.status(500).json({ error: 'Error interno del servidor.', ...(detail && { detail }) });
};

module.exports = errorHandler;
