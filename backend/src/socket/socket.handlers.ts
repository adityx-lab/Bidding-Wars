
import type { Server, Socket } from "socket.io";
import { prisma } from "../config/prisma";

const ROOM_PREFIX = "auction:";

interface JoinRoomPayload {
  roomCode?: string;
}

interface SocketResponse {
  success: boolean;
  message: string;
}

const getSocketRoom = (roomCode: string): string =>
  `${ROOM_PREFIX}${roomCode}`;

const broadcastParticipants = async (
  io: Server,
  roomId: string,
  roomCode: string
): Promise<void> => {
  const participants = await prisma.roomParticipant.findMany({
    where: {
      roomId,
      status: {
        not: "LEFT",
      },
    },
    select: {
      id: true,
      userId: true,
      role: true,
      status: true,
      purseRemaining: true,
      user: {
        select: {
          id: true,
          username: true,
        },
      },
      franchise: {
        select: {
          id: true,
          name: true,
          shortName: true,
          logoUrl: true,
        },
      },
    },
    orderBy: {
      joinedAt: "asc",
    },
  });

  io.to(getSocketRoom(roomCode)).emit("room:participants", {
    roomCode,
    participants,
  });
};

export const registerSocketHandlers = (io: Server): void => {
  io.on("connection", (socket: Socket) => {
    const userId = socket.data.userId as string;

    console.log(`Authenticated socket connected: ${socket.id}`);
    console.log(`User ID: ${userId}`);

    // Join an existing auction room
    socket.on(
      "room:join",
      async (
        payload: JoinRoomPayload,
        acknowledge?: (response: SocketResponse) => void
      ) => {
        try {
          const roomCode =
            typeof payload?.roomCode === "string"
              ? payload.roomCode.trim().toUpperCase()
              : "";

          if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
            acknowledge?.({
              success: false,
              message: "Invalid room code",
            });
            return;
          }

          const participant = await prisma.roomParticipant.findFirst({
            where: {
              userId,
              status: {
                in: ["ACTIVE", "DISCONNECTED"],
              },
              room: {
                code: roomCode,
                status: {
                  in: ["WAITING", "IN_PROGRESS"],
                },
              },
            },
            include: {
              user: {
                select: {
                  username: true,
                },
              },
              room: {
                select: {
                  id: true,
                  code: true,
                  status: true,
                },
              },
            },
          });

          if (!participant) {
            acknowledge?.({
              success: false,
              message: "You are not an active participant of this room",
            });
            return;
          }

          // Restore participant presence after reconnection
          await prisma.roomParticipant.update({
            where: {
              id: participant.id,
            },
            data: {
              status: "ACTIVE",
            },
          });

          const socketRoom = getSocketRoom(roomCode);

          await socket.join(socketRoom);

          acknowledge?.({
            success: true,
            message: "Joined auction room successfully",
          });

          // Notify other connected players with their username
          socket.to(socketRoom).emit("room:player_joined", {
            userId,
            username: participant.user.username,
          });

          // Synchronize complete participant list
          await broadcastParticipants(
            io,
            participant.room.id,
            roomCode
          );

          console.log(
            `User ${participant.user.username} joined socket room ${roomCode}`
          );
        } catch (error) {
          console.error("Socket room join error:", error);

          acknowledge?.({
            success: false,
            message: "Unable to join auction room",
          });
        }
      }
    );

    // Leave socket room without leaving the auction
    socket.on(
      "room:leave",
      async (
        payload: JoinRoomPayload,
        acknowledge?: (response: SocketResponse) => void
      ) => {
        try {
          const roomCode =
            typeof payload?.roomCode === "string"
              ? payload.roomCode.trim().toUpperCase()
              : "";

          if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
            acknowledge?.({
              success: false,
              message: "Invalid room code",
            });
            return;
          }

          await socket.leave(getSocketRoom(roomCode));

          acknowledge?.({
            success: true,
            message: "Left socket room successfully",
          });

          console.log(
            `User ${userId} left socket room ${roomCode}`
          );
        } catch (error) {
          console.error("Socket room leave error:", error);

          acknowledge?.({
            success: false,
            message: "Unable to leave socket room",
          });
        }
      }
    );

    // Handle disconnection
    socket.on("disconnecting", async () => {
      try {
        for (const socketRoom of socket.rooms) {
          if (!socketRoom.startsWith(ROOM_PREFIX)) {
            continue;
          }

          const roomCode = socketRoom.slice(ROOM_PREFIX.length);

          // Check whether this user has another socket connected
          const connectedSockets = await io
            .in(socketRoom)
            .fetchSockets();

          const hasOtherSocket = connectedSockets.some(
            (connectedSocket) =>
              connectedSocket.id !== socket.id &&
              connectedSocket.data.userId === userId
          );

          if (hasOtherSocket) {
            continue;
          }

          const participant = await prisma.roomParticipant.findFirst({
            where: {
              userId,
              room: {
                code: roomCode,
              },
              status: "ACTIVE",
            },
            select: {
              id: true,
              roomId: true,
            },
          });

          if (!participant) {
            continue;
          }

          await prisma.roomParticipant.update({
            where: {
              id: participant.id,
            },
            data: {
              status: "DISCONNECTED",
            },
          });

          socket.to(socketRoom).emit("room:player_disconnected", {
            userId,
          });

          await broadcastParticipants(
            io,
            participant.roomId,
            roomCode
          );

          console.log(
            `User ${userId} disconnected from room ${roomCode}`
          );
        }
      } catch (error) {
        console.error("Socket disconnect handling error:", error);
      }
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};
