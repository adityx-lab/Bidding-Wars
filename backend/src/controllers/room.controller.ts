import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";

import {
  createRoomSchema,
  joinRoomSchema,
} from "../validators/room.validator";

import {
  createRoom,
  joinRoom,
  getRoomByCode,
  getFranchises,
  RoomError,
} from "../services/room.service";

// GET /api/rooms/franchises
export const listFranchises = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const franchises = await getFranchises();

    res.status(200).json({
      success: true,
      count: franchises.length,
      franchises,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/rooms
export const createRoomController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = createRoomSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid room details",
        errors: validation.error.issues,
      });
      return;
    }

    const room = await createRoom(req.userId, validation.data);

    res.status(201).json({
      success: true,
      message: "Room created successfully",
      room,
    });
  } catch (error) {
    if (error instanceof RoomError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
};

// POST /api/rooms/:code/join
export const joinRoomController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = joinRoomSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid join request",
        errors: validation.error.issues,
      });
      return;
    }

    const participant = await joinRoom(
      req.userId,
      String(req.params.code),
      validation.data
    );

    res.status(201).json({
      success: true,
      message: "Joined room successfully",
      participant,
    });
  } catch (error) {
    if (error instanceof RoomError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
};

// GET /api/rooms/:code
export const getRoomController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const room = await getRoomByCode(String(req.params.code));

    res.status(200).json({
      success: true,
      room,
    });
  } catch (error) {
    if (error instanceof RoomError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
};