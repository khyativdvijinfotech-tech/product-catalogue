export default function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestedStatusCode = error.statusCode ?? error.status;
  const statusCode =
    Number.isInteger(requestedStatusCode) && requestedStatusCode >= 400 && requestedStatusCode < 600
      ? requestedStatusCode
      : 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : error.message;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    status: 'error',
    message
  });
}
