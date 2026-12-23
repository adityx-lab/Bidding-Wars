import jwt, { type SignOptions } from "jsonwebtoken";

const getSecret = (): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }

  return secret;
};

export const generateAccessToken = (userId: string): string => {
  const expiresIn = (
    process.env.JWT_EXPIRES_IN || "1d"
  ) as SignOptions["expiresIn"];

  return jwt.sign(
    { userId },
    getSecret(),
    { expiresIn }
  );
};

export const verifyAccessToken = (token: string): string => {
  const decoded = jwt.verify(token, getSecret());

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string"
  ) {
    throw new Error("Invalid token payload");
  }

  return decoded.userId;
};