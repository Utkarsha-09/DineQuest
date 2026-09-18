// ======================================================
// CENTRALIZED ERROR HANDLING MIDDLEWARE
// ======================================================

const errorHandler = (err, req, res, next) => {
  // If response headers have already been sent, delegate to default Express handler
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";
  let details = undefined;

  // 1. MongoDB / Mongoose Invalid ObjectId (CastError)
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ID format for resource: ${err.value}`;
  }

  // 2. Mongoose Schema Validation Error
  else if (err.name === "ValidationError") {
    statusCode = 400;
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    message = "Validation Error";
    details = errors.length > 0 ? errors : [err.message];
  }

  // 3. MongoDB Duplicate Key Error (E11000)
  else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || "resource";
    message = `A record with this ${field} already exists`;
  }

  // 4. JWT Authentication Errors
  else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token has expired";
  }

  // 5. Malformed JSON Body (BodyParser SyntaxError)
  else if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Malformed JSON payload in request body";
  }

  // 6. CORS Policy Rejection
  else if (err.message && err.message.includes("CORS")) {
    statusCode = 403;
    message = "Access forbidden: Blocked by CORS policy";
  }

  // Server-side diagnostic logging (sanitized, zero credentials/tokens/PII)
  const isProd = process.env.NODE_ENV === "production";

  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: statusCode >= 500 ? "ERROR" : "WARN",
      method: req.method,
      path: req.originalUrl,
      status: statusCode,
      errorName: err.name || "Error",
      message: err.message,
      ...(isProd ? {} : { stack: err.stack }),
    })
  );

  // In production, mask unhandled internal server errors
  if (isProd && statusCode === 500) {
    message = "Internal Server Error";
  }

  return res.status(statusCode).json({
    status: statusCode,
    message,
    ...(details ? { details } : {}),
    ...(!isProd && statusCode === 500 ? { stack: err.stack } : {}),
  });
};

module.exports = errorHandler;
