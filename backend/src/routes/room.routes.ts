import { Router, type RequestHandler } from "express";

import { authenticate } from "../middleware/auth.middleware";

import {
  listFranchises,
  createRoomController,
  joinRoomController,
  getRoomController,
} from "../controllers/room.controller";

import type { AuthenticatedRequest } from "../middleware/auth.middleware";

const router = Router();

// Adapter for async controllers and Express handler types.
const asyncHandler = (
  handler: (
    req: AuthenticatedRequest,
    res: Parameters<RequestHandler>[1],
    next: Parameters<RequestHandler>[2]
  ) => Promise<void>
): RequestHandler => {
  return (req, res, next) => {
    void handler(req as AuthenticatedRequest, res, next);
  };
};

// All room endpoints require authentication.
router.use(authenticate);

// GET /api/rooms/franchises
router.get("/franchises", asyncHandler(listFranchises));

// POST /api/rooms
router.post("/", asyncHandler(createRoomController));

// POST /api/rooms/:code/join
router.post("/:code/join", asyncHandler(joinRoomController));

// GET /api/rooms/:code
router.get("/:code", asyncHandler(getRoomController));

export default router;