import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Connecting to Neon PostgreSQL...");

    const result = await prisma.$queryRaw<
      Array<{ database: string; schema: string }>
    >`
      SELECT
        current_database() AS database,
        current_schema() AS schema
    `;

    console.log("Connected successfully!");
    console.log("Database:", result[0].database);
    console.log("Schema:", result[0].schema);
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();