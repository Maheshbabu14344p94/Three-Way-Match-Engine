export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const code = err.code || 'internal_error';
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    error: { code, message: status >= 500 ? 'Internal server error' : err.message }
  });
}
