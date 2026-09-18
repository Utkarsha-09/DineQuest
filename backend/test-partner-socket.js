require("dotenv").config();
const { io } = require("socket.io-client");

const SOCKET_URL = process.env.SOCKET_URL || "http://localhost:5000";

const partnerLogin = async () => {
  try {
    const email = process.env.TEST_PARTNER_EMAIL;
    const password = process.env.TEST_PARTNER_PASSWORD;

    if (!email || !password) {
      throw new Error(
        "TEST_PARTNER_EMAIL and TEST_PARTNER_PASSWORD environment variables are required"
      );
    }

    const response = await fetch(
      "http://localhost:5000/api/partners/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Partner login failed"
      );
    }

    return data;
  } catch (error) {
    console.error(
      "Partner login error:",
      error.message
    );

    process.exit(1);
  }
};

const startTest = async () => {
  const login = await partnerLogin();

  console.log("Partner login successful ✅");

  const socket = io(SOCKET_URL);

  socket.on("connect", () => {
    console.log(
      "Socket connected:",
      socket.id
    );

    socket.emit(
      "partner:join",
      login.token
    );
  });

  socket.on("partner:joined", (data) => {
    console.log(
      "Partner joined socket room ✅"
    );

    console.log(data);

    console.log(
      "\nWaiting for quest:started event...\n"
    );
  });

  socket.on("partner:error", (data) => {
    console.error(
      "Partner socket error ❌"
    );

    console.error(data);
  });

  socket.on("quest:started", (data) => {
    console.log(
      "\n================================"
    );

    console.log(
      "🚀 NEW QUEST STARTED!"
    );

    console.log(
      "================================"
    );

    console.log(
      JSON.stringify(data, null, 2)
    );
  });

  socket.on("disconnect", () => {
    console.log(
      "Socket disconnected 🔌"
    );
  });

  socket.on("connect_error", (error) => {
    console.error(
      "Socket connection error:",
      error.message
    );
  });
};

startTest();