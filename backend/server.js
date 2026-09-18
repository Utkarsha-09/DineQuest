const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

require("dotenv").config();

// ======================================================
// CORS ENVIRONMENT CONFIGURATION
// ======================================================

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
  : [
      "http://localhost:3000",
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
// ROUTES
// ======================================================

const userRoutes = require("./src/routes/userRoutes");
const experienceRoutes = require("./src/routes/experienceRoutes");
const questRoutes = require("./src/routes/questRoutes");
const questCompletionRoutes = require("./src/routes/questCompletionRoutes");
const badgeRoutes = require("./src/routes/badgeRoutes");
const questSessionRoutes = require("./src/routes/questSessionRoutes");
const partnerRoutes = require("./src/routes/partnerRoutes");

// ======================================================
// RATE LIMITERS
// ======================================================

const { apiLimiter } = require("./src/middleware/rateLimiter");

// ======================================================
// SOCKET
// ======================================================

const setupSocket = require("./src/socket/socket");

// ======================================================
// APP
// ======================================================

const app = express();

// ======================================================
// HTTP SERVER
// ======================================================

const server = http.createServer(app);

// ======================================================
// SOCKET.IO
// ======================================================

const io = new Server(server, {
  cors: {
    origin: corsOriginValidator,
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
    ],
  },
});

// Initialize socket events
setupSocket(io);

// Make Socket.IO available inside controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ======================================================
// MIDDLEWARE
// ======================================================

app.use(cors(corsOptions));
app.use(express.json());

// Apply relaxed rate limiter to all API endpoints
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

// ======================================================
// HEALTH / TEST ROUTE
// ======================================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to DineQuest API 🚀",
    realtime: "Socket.IO enabled ⚡",
    status: "Healthy",
  });
});

// ======================================================
// 404 HANDLER
// ======================================================

app.use((req, res) => {
  res.status(404).json({
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ======================================================
// CENTRALIZED ERROR HANDLER
// ======================================================

app.use((err, req, res, next) => {
  console.error("Centralized Server Error:", err.message || err);

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV !== "production" ? { stack: err.stack } : {}),
  });
});

// ======================================================
// MONGODB
// ======================================================

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log(
      "MongoDB connected successfully ✅"
    );

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, () => {
      console.log(
        `DineQuest server running on port ${PORT} 🚀`
      );

      console.log(
        `Socket.IO running on port ${PORT} ⚡`
      );
    });
  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed ❌"
    );

    console.error(error.message);
  });