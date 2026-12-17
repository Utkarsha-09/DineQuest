const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const dns = require("node:dns");
const { Server } = require("socket.io");

require("dotenv").config();
// Use Google DNS for local development
if (process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

// ======================================================
// CORS ENVIRONMENT CONFIGURATION
// ======================================================

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
  : [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:8081",
      "http://127.0.0.1:8081",
      "http://localhost:19006",
    ];

const corsOriginValidator = (origin, callback) => {
  // Mobile applications (Expo / React Native) and curl/Postman do not send an Origin header
  if (!origin) {
    return callback(null, true);
  }

  if (process.env.NODE_ENV !== "production") {
    return callback(null, true);
  }

  if (allowedOrigins.includes(origin)) {
    return callback(null, true);
  }

  return callback(new Error("Blocked by CORS policy"), false);
};

const corsOptions = {
  origin: corsOriginValidator,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// ======================================================
// ROUTES & MIDDLEWARES
// ======================================================

const userRoutes = require("./src/routes/userRoutes");
const experienceRoutes = require("./src/routes/experienceRoutes");
const questRoutes = require("./src/routes/questRoutes");
const questCompletionRoutes = require("./src/routes/questCompletionRoutes");
const badgeRoutes = require("./src/routes/badgeRoutes");
const questSessionRoutes = require("./src/routes/questSessionRoutes");
const partnerRoutes = require("./src/routes/partnerRoutes");
const socialRoutes = require("./src/routes/socialRoutes");
const healthRoutes = require("./src/routes/healthRoutes");
const adminRoutes = require("./src/routes/adminRoutes");
const activityRoutes = require("./src/routes/activityRoutes");
const bookingRoutes = require("./src/routes/bookingRoutes");
const discoveryRoutes = require("./src/routes/discoveryRoutes");

const { apiLimiter } = require("./src/middleware/rateLimiter");
const requestLogger = require("./src/middleware/requestLogger");
const errorHandler = require("./src/middleware/errorHandler");
const setupSocket = require("./src/socket/socket");
const {
  startStaleSessionWorker,
  stopStaleSessionWorker,
} = require("./src/services/staleSessionService");

// ======================================================
// EXPRESS APP CONFIGURATION
// ======================================================

const app = express();

// Trust reverse proxy (enables proper client IP resolution for rate limiters behind Cloudflare/ALB/Render)
app.set("trust proxy", 1);

// HTTP Server
const server = http.createServer(app);

// ======================================================
// SOCKET.IO
// ======================================================

const io = new Server(server, {
  cors: {
    origin: corsOriginValidator,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  },
});

// Engine connection error logging
io.engine.on("connection_error", (err) => {
  console.warn(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "WARN",
      event: "SOCKET_CONNECTION_ERROR",
      code: err.code,
      message: err.message,
    })
  );
});

// Initialize socket events
setupSocket(io);

// Make Socket.IO available inside controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ======================================================
// CORE MIDDLEWARE
// ======================================================

app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));

// Structured request logging
app.use(requestLogger);

// ======================================================
// HEALTH / PROBES (UNTHROTTLED)
// ======================================================

app.use("/api/health", healthRoutes);

// Root Index
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to DineQuest API 🚀",
    realtime: "Socket.IO enabled ⚡",
    status: "Healthy",
  });
});

// Apply rate limiter to all /api endpoints except health
app.use("/api", apiLimiter);

// ======================================================
// API ROUTES
// ======================================================

app.use("/api/users", userRoutes);
app.use("/api/experiences", experienceRoutes);
app.use("/api/quests", questRoutes);
app.use("/api/quest-completions", questCompletionRoutes);
app.use("/api/badges", badgeRoutes);
app.use("/api/quest-sessions", questSessionRoutes);
app.use("/api/partners", partnerRoutes);
app.use("/api/partner", partnerRoutes);
app.use("/api/social", socialRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/discovery", discoveryRoutes);

// ======================================================
// 404 HANDLER
// ======================================================

app.use((req, res) => {
  res.status(404).json({
    status: 404,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ======================================================
// CENTRALIZED ERROR HANDLER
// ======================================================

app.use(errorHandler);

// ======================================================
// GRACEFUL SHUTDOWN & PROCESS CRASH TRAPS
// ======================================================

let isShuttingDown = false;

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "INFO",
      event: "SHUTDOWN_INITIATED",
      signal,
    })
  );

  // Safety timeout: force exit if graceful teardown exceeds 10 seconds
  const forceExitTimer = setTimeout(() => {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "ERROR",
        event: "SHUTDOWN_TIMEOUT_FORCE_EXIT",
      })
    );
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    // 1. Stop accepting new HTTP requests
    await new Promise((resolve) => {
      server.close((err) => {
        if (err) console.error("Error closing HTTP server:", err.message);
        resolve();
      });
    });

    // 2. Stop Socket.IO server
    await new Promise((resolve) => {
      io.close(() => resolve());
    });

    // 3. Stop background workers
    stopStaleSessionWorker();

    // 4. Close MongoDB connection pool
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close(false);
      console.log("[Shutdown] MongoDB connection closed cleanly ✅");
    }

    console.log("[Shutdown] Graceful shutdown completed cleanly ✅");
    process.exit(exitCode);
  } catch (err) {
    console.error("[Shutdown] Error during graceful shutdown:", err.message);
    process.exit(1);
  }
};

// Process Crash Traps: Log sanitized diagnostics, do NOT continue serving traffic
process.on("uncaughtException", (err) => {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "FATAL",
      event: "UNCAUGHT_EXCEPTION",
      errorName: err.name,
      message: err.message,
      stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
    })
  );
  gracefulShutdown("uncaughtException", 1);
});

process.on("unhandledRejection", (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "FATAL",
      event: "UNHANDLED_REJECTION",
      message,
      stack: reason instanceof Error && process.env.NODE_ENV !== "production" ? reason.stack : undefined,
    })
  );
  gracefulShutdown("unhandledRejection", 1);
});

process.on("SIGTERM", () => gracefulShutdown("SIGTERM", 0));
process.on("SIGINT", () => gracefulShutdown("SIGINT", 0));

// ======================================================
// DATABASE & SERVER STARTUP
// ======================================================

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected successfully ✅");

    // Initialize startup recovery and background stale session worker
    startStaleSessionWorker();

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, () => {
      console.log(`DineQuest server running on port ${PORT} 🚀`);
      console.log(`Socket.IO running on port ${PORT} ⚡`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed ❌", error.message);
    process.exit(1);
  });