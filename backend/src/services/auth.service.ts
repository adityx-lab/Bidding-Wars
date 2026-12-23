import { Prisma } from "@prisma/client";

import { prisma } from "../config/prisma";
import { hashPassword, comparePassword } from "../utils/password";

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "AuthError";
  }
}

// REGISTER USER
export const registerUser = async (data: {
  username: string;
  email: string;
  password: string;
}) => {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email: data.email },
        { username: data.username },
      ],
    },
    select: {
      email: true,
      username: true,
    },
  });

  if (existingUser) {
    if (existingUser.email === data.email) {
      throw new AuthError("Email already registered", 409);
    }

    throw new AuthError("Username already taken", 409);
  }

  const passwordHash = await hashPassword(data.password);

  try {
    return await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AuthError(
        "Email or username already registered",
        409
      );
    }

    throw error;
  }
};

// LOGIN USER
export const loginUser = async (
  email: string,
  password: string
) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AuthError("Invalid email or password", 401);
  }

  const passwordMatches = await comparePassword(
    password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new AuthError("Invalid email or password", 401);
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  };
};

// GET USER PROFILE
export const getUserById = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AuthError("User not found", 404);
  }

  return user;
};