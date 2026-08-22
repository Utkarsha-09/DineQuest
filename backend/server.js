const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

require("dotenv").config();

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
    origin: "*",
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

app.use(cors());

app.use(express.json());

// ======================================================
// API ROUTES
// ======================================================

app.use("/api/users", userRoutes);

app.use("/api/experiences", experienceRoutes);

app.use("/api/quests", questRoutes);

app.use(
  "/api/quest-completions",
  questCompletionRoutes
);

app.use("/api/badges", badgeRoutes);

app.use(
  "/api/quest-sessions",
  questSessionRoutes
);

app.use(
  "/api/partners",
  partnerRoutes
);

// ======================================================
// TEST ROUTE
// ======================================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to DineQuest API 🚀",
    realtime: "Socket.IO enabled ⚡",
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