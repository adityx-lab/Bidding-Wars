import { randomInt } from "crypto";

const CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const generateRoomCode = (length = 6): string => {
  let code = "";

  for (let i = 0; i < length; i++) {
    code += CHARACTERS[randomInt(CHARACTERS.length)];
  }

  return code;
};