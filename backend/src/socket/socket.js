const jwt = require("jsonwebtoken");
const Partner = require("../models/Partner");

const setupSocket = (io) => {
  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id} 🔌`);

    // ==================================================
    // PARTNER JOINS THEIR PRIVATE ROOM
    // ==================================================

    socket.on("partner:join", async (token) => {
      try {
        if (!token) {
          socket.emit("partner:error", {
            message: "Partner token is required",
          });

          return;
        }

        if (!process.env.JWT_SECRET) {
          socket.emit("partner:error", {
            message: "Authentication configuration error",
          });

          return;
        }

        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET
        );

        if (
          !decoded.partnerId ||
          decoded.role !== "PARTNER"
        ) {
          socket.emit("partner:error", {
            message: "Invalid partner token",
          });

          return;
        }

        const partner = await Partner.findById(
          decoded.partnerId
        ).select("_id businessName isActive");

        if (!partner) {
          socket.emit("partner:error", {
            message: "Partner not found",
          });

          return;
        }

        if (!partner.isActive) {
          socket.emit("partner:error", {
            message: "Partner account is inactive",
          });

          return;
        }

        const roomName = `partner:${partner._id}`;

        await socket.join(roomName);

        socket.partnerId = partner._id.toString();

        console.log(
          `Partner ${partner.businessName} joined room ${roomName}`
        );

        socket.emit("partner:joined", {
          message: "Partner real-time connection established ⚡",
          partnerId: partner._id,
          room: roomName,
        });
      } catch (error) {
        console.error(
          "Partner socket authentication error:",
          error.message
        );

        socket.emit("partner:error", {
          message: "Invalid or expired partner token",
        });
      }
    });

    // ==================================================
    // DISCONNECT
    // ==================================================

    socket.on("disconnect", () => {
      console.log(
        `Socket disconnected: ${socket.id} 🔌`
      );
    });
  });
};

module.exports = setupSocket;