const jwt = require("jsonwebtoken");
const Partner = require("../models/Partner");
const User = require("../models/User");

const setupSocket = (io) => {
  io.on("connection", (socket) => {
    // Socket error handler
    socket.on("error", (err) => {
      console.warn(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "WARN",
          event: "SOCKET_CLIENT_ERROR",
          socketId: socket.id,
          message: err.message,
        })
      );
    });

    // Optional handshake authentication
    const handshakeToken = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (handshakeToken && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(handshakeToken, process.env.JWT_SECRET);
        if (decoded.partnerId && decoded.role === "PARTNER") {
          const roomName = `partner:${decoded.partnerId}`;
          socket.join(roomName);
          socket.partnerId = decoded.partnerId.toString();
        } else if (decoded.userId) {
          const roomName = `user:${decoded.userId}`;
          socket.join(roomName);
          socket.userId = decoded.userId.toString();
        }
      } catch {
        // Handshake auth failure is non-fatal; client may still emit partner:join or explorer:join
      }
    }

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

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded.partnerId || decoded.role !== "PARTNER") {
          socket.emit("partner:error", {
            message: "Invalid partner token",
          });
          return;
        }

        const partner = await Partner.findById(decoded.partnerId).select(
          "_id businessName isActive"
        );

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

        socket.emit("partner:joined", {
          message: "Partner real-time connection established ⚡",
          partnerId: partner._id,
          room: roomName,
        });
      } catch (error) {
        socket.emit("partner:error", {
          message: "Invalid or expired partner token",
        });
      }
    });

    // ==================================================
    // EXPLORER JOINS THEIR PRIVATE ROOM (FOR REAL-TIME VERIFICATION)
    // ==================================================

    socket.on("explorer:join", async (token) => {
      try {
        if (!token || !process.env.JWT_SECRET) {
          return;
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded.userId) {
          return;
        }

        const user = await User.findById(decoded.userId).select("_id name");
        if (!user) {
          return;
        }

        const roomName = `user:${user._id}`;
        await socket.join(roomName);
        socket.userId = user._id.toString();

        socket.emit("explorer:joined", {
          message: "Explorer real-time connection established ⚡",
          userId: user._id,
          room: roomName,
        });
      } catch (error) {
        // Silently drop invalid explorer socket tokens
      }
    });

    // ==================================================
    // DISCONNECT
    // ==================================================

    socket.on("disconnect", () => {
      // Clean teardown handled automatically by Socket.IO
    });
  });
};

module.exports = setupSocket;