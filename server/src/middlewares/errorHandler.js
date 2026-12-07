export function notFound(req, res) {
  res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Ruta no encontrada' });
}

export function errorHandler(error, req, res, next) {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(error.statusCode || 500).json({
    ok: false,
    code: error.code || 'INTERNAL_ERROR',
    message: error.statusCode ? error.message : 'Error interno del servidor'
  });
}

