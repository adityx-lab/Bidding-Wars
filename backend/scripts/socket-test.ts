
import { io, type Socket } from "socket.io-client";

const BASE_URL = "http://localhost:5000";
const ROOM_CODE = "9KSJYD";

const players = [
  {
    username: "bwtest_193703",
    email: "bwtest_193703@example.com",
    password: "BiddingWars@123",
  },
  {
    username: "bwplayer_194251378",
    email: "bwplayer_194251378@example.com",
    password: "BiddingWars@123",
  },
];

interface LoginResponse {
  success?: boolean;
  token?: string;
  data?: {
    token?: string;
    accessToken?: string;
  };
  accessToken?: string;
}

async function login(email: string, password: string): Promise<string> {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const body = (await response.json()) as LoginResponse;

  if (!response.ok) {
    throw new Error(`Login failed: HTTP ${response.status}`);
  }

  const token =
    body.token ??
    body.accessToken ??
    body.data?.token ??
    body.data?.accessToken;

  if (!token) {
    throw new Error("Login response did not contain an access token.");
  }

  return token;
}

function connectSocket(token: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(BASE_URL, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    socket.once("connect", () => resolve(socket));

    socket.once("connect_error", (error) => {
      socket.disconnect();
      reject(error);
    });
  });
}

function joinRoom(socket: Socket, playerName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    socket.emit(
      "room:join",
      { roomCode: ROOM_CODE },
      (response: { success: boolean; message: string }) => {
        console.log(`${playerName}: ${response.message}`);

        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.message));
        }
      }
    );
  });
}

async function main() {
  const sockets: Socket[] = [];

  try {
    console.log("\n========== BIDDING WARS SOCKET TEST ==========\n");

    console.log("1. Logging in both players...");

    const tokens = await Promise.all(
      players.map((player) => login(player.email, player.password))
    );

    console.log("Both players authenticated successfully.\n");

    console.log("2. Connecting both Socket.IO clients...");

    const connectedSockets = await Promise.all(
      tokens.map((token) => connectSocket(token))
    );

    sockets.push(...connectedSockets);

    connectedSockets.forEach((socket, index) => {
      console.log(
        `${players[index].username} connected: ${socket.id}`
      );
    });

    const participantUpdates: number[] = [0, 0];

    connectedSockets.forEach((socket, index) => {
      socket.on("room:participants", (data) => {
        participantUpdates[index]++;

        console.log(
          `Participant update received by ${players[index].username}:`,
          data.participants.length,
          "participants"
        );
      });

      socket.on("room:player_joined", (data) => {
        console.log("Player joined event:", data);
      });
    });

    console.log("\n3. Joining auction room...");

    await joinRoom(connectedSockets[0], players[0].username);
    await joinRoom(connectedSockets[1], players[1].username);

    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("\n4. Verifying real-time participant updates...");

    const passed = participantUpdates.every((count) => count > 0);

    if (!passed) {
      throw new Error("One or both clients did not receive participant updates.");
    }

    console.log("\n========== SOCKET TEST PASSED ==========");
    console.log("Both players authenticated.");
    console.log("Both players connected.");
    console.log("Both players joined the auction room.");
    console.log("Real-time participant updates received by both.");
  } catch (error) {
    console.error("\nSOCKET TEST FAILED:");
    console.error(error);
    process.exitCode = 1;
  } finally {
    sockets.forEach((socket) => socket.disconnect());
  }
}

main();
