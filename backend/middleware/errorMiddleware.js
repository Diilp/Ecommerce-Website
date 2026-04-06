function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "Internal server error.";

  if (error.name === "ValidationError") {
    statusCode = 400;
  }

  if (error.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${error.path || "resource"} value.`;
  }

  if (error.code === 11000) {
    statusCode = 409;
    message = "A record with that value already exists.";
  }

  if (error.message === "Origin is not allowed by CORS.") {
    statusCode = 403;
  }

  if (error.type === "entity.too.large" || error.status === 413) {
    statusCode = 413;
    message = "Uploaded image is too large. Please choose a smaller image or increase REQUEST_BODY_LIMIT in backend/.env.";
  }

  if (res.headersSent) {
    return next(error);
  }

  return res.status(statusCode).json({
    error: message
  });
}

module.exports = {
  notFound,
  errorHandler
};
