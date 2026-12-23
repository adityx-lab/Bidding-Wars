import { z } from "zod";

export const createRoomSchema = z.object({
  name: z.string()
    .trim()
    .min(3, "Room name must contain at least 3 characters")
    .max(40, "Room name cannot exceed 40 characters"),

  maxParticipants: z.coerce.number()
    .int()
    .min(2, "Minimum 2 participants required")
    .max(10, "Maximum 10 participants allowed")
    .default(10),

  isPrivate: z.boolean().default(false),

  franchiseId: z.string().min(1).optional(),
});

export const joinRoomSchema = z.object({
  franchiseId: z.string().min(1, "Please select a franchise"),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;