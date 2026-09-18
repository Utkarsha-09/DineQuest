// ======================================================
// STRUCTURED HTTP REQUEST LOGGER MIDDLEWARE
// ======================================================

const requestLogger = (req, res, next) => {
  const startTime = Date.now();

  res.on("finish", () => {
    // Suppress high-frequency health probes from log clutter
    if (req.originalUrl.startsWith("/api/health")) {
      return;
    }

    const durationMs = Date.now() - startTime;
    const statusCode = res.statusCode;
    const level = statusCode >= 500 ? "ERROR" : statusCode >= 400 ? "WARN" : "INFO";

    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      method: req.method,
      path: req.originalUrl,
      status: statusCode,
      durationMs,
      ip: req.ip,
      userId: req.auth?.id ? String(req.auth.id) : null,
      authType: req.auth?.type || null,
    };

    console.log(JSON.stringify(logEntry));
  });

  next();
};

module.exports = requestLogger;
