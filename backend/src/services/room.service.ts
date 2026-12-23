import {
  Prisma,
  RoomStatus,
  ParticipantRole,
  ParticipantStatus,
} from "@prisma/client";

import { prisma } from "../config/prisma";
import { generateRoomCode } from "../utils/room-code";

import type {
  CreateRoomInput,
  JoinRoomInput,
} from "../validators/room.validator";

export class RoomError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = "RoomError";
  }
}

const isPrismaError = (error: unknown, code: string): boolean => {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === code
  );
};

// GET AVAILABLE FRANCHISES
export const getFranchises = async () => {
  return prisma.franchise.findMany({
    select: {
      id: true,
      name: true,
      shortName: true,
      slug: true,
      logoUrl: true,
    },
    orderBy: {
      name: "asc",
    },
  });
};

// CREATE ROOM
export const createRoom = async (
  userId: string,
  data: CreateRoomInput
) => {
  if (data.franchiseId) {
    const franchise = await prisma.franchise.findUnique({
      where: { id: data.franchiseId },
      select: { id: true },
    });

    if (!franchise) {
      throw new RoomError("Selected franchise does not exist", 404);
    }
  }

  // Retry if a generated room code already exists.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode();

    try {
      return await prisma.$transaction(async (tx) => {
        const room = await tx.auctionRoom.create({
          data: {
            name: data.name,
            code,
            hostId: userId,
            maxParticipants: data.maxParticipants,
            isPrivate: data.isPrivate,
          },
        });

        await tx.roomParticipant.create({
          data: {
            roomId: room.id,
            userId,
            franchiseId: data.franchiseId ?? null,
            role: ParticipantRole.HOST,
            status: ParticipantStatus.ACTIVE,
          },
        });

        return tx.auctionRoom.findUniqueOrThrow({
          where: { id: room.id },
          include: {
            participants: {
              include: {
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
            },
          },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const target = error.meta?.target;

        const isCodeCollision =
          Array.isArray(target) && target.includes("code");

        if (isCodeCollision) {
          continue;
        }

        throw new RoomError(
          "Unable to create room because of a database conflict",
          409
        );
      }

      throw error;
    }
  }

  throw new RoomError(
    "Could not generate a unique room code. Try again.",
    503
  );
};

// JOIN ROOM
export const joinRoom = async (
  userId: string,
  roomCode: string,
  data: JoinRoomInput
) => {
  const code = roomCode.trim().toUpperCase();

  try {
    return await prisma.$transaction(
      async (tx) => {
        const room = await tx.auctionRoom.findUnique({
          where: { code },
          select: {
            id: true,
            status: true,
            maxParticipants: true,
          },
        });

        if (!room) {
          throw new RoomError("Room not found", 404);
        }

        if (room.status !== RoomStatus.WAITING) {
          throw new RoomError(
            "This room is no longer accepting participants",
            400
          );
        }

        const existingParticipant =
          await tx.roomParticipant.findUnique({
            where: {
              roomId_userId: {
                roomId: room.id,
                userId,
              },
            },
          });

        if (existingParticipant) {
          throw new RoomError(
            "You have already joined this room",
            409
          );
        }

        const franchise = await tx.franchise.findUnique({
          where: { id: data.franchiseId },
          select: { id: true },
        });

        if (!franchise) {
          throw new RoomError(
            "Selected franchise does not exist",
            404
          );
        }

        const participantCount =
          await tx.roomParticipant.count({
            where: {
              roomId: room.id,
              status: {
                not: ParticipantStatus.LEFT,
              },
            },
          });

        if (participantCount >= room.maxParticipants) {
          throw new RoomError("This room is full", 409);
        }

        return tx.roomParticipant.create({
          data: {
            roomId: room.id,
            userId,
            franchiseId: data.franchiseId,
            role: ParticipantRole.PLAYER,
            status: ParticipantStatus.ACTIVE,
          },
          include: {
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
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof RoomError) {
      throw error;
    }

    if (isPrismaError(error, "P2002")) {
      throw new RoomError(
        "You or another participant has already selected this franchise or joined this room",
        409
      );
    }

    if (isPrismaError(error, "P2034")) {
      throw new RoomError(
        "The room was updated by another request. Please try joining again.",
        409
      );
    }

    throw error;
  }
};

// GET ROOM DETAILS
export const getRoomByCode = async (roomCode: string) => {
  const code = roomCode.trim().toUpperCase();

  const room = await prisma.auctionRoom.findUnique({
    where: { code },
    include: {
      participants: {
        where: {
          status: {
            not: ParticipantStatus.LEFT,
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
        include: {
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
      },
    },
  });

  if (!room) {
    throw new RoomError("Room not found", 404);
  }

  return room;
};