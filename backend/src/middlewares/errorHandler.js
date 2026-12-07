export default function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    code: error.code || 'INTERNAL_ERROR',
    error: statusCode >= 500 ? 'Error interno del servidor.' : error.message
  });
}