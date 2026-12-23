import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const franchises = [
  {
    name: "Chennai Super Kings",
    shortName: "CSK",
    slug: "chennai-super-kings",
  },
  {
    name: "Delhi Capitals",
    shortName: "DC",
    slug: "delhi-capitals",
  },
  {
    name: "Gujarat Titans",
    shortName: "GT",
    slug: "gujarat-titans",
  },
  {
    name: "Kolkata Knight Riders",
    shortName: "KKR",
    slug: "kolkata-knight-riders",
  },
  {
    name: "Lucknow Super Giants",
    shortName: "LSG",
    slug: "lucknow-super-giants",
  },
  {
    name: "Mumbai Indians",
    shortName: "MI",
    slug: "mumbai-indians",
  },
  {
    name: "Punjab Kings",
    shortName: "PBKS",
    slug: "punjab-kings",
  },
  {
    name: "Rajasthan Royals",
    shortName: "RR",
    slug: "rajasthan-royals",
  },
  {
    name: "Royal Challengers Bengaluru",
    shortName: "RCB",
    slug: "royal-challengers-bengaluru",
  },
  {
    name: "Sunrisers Hyderabad",
    shortName: "SRH",
    slug: "sunrisers-hyderabad",
  },
];

async function main(): Promise<void> {
  console.log("----------------------------------");
  console.log("🏏 BIDDING WARS - IPL FRANCHISE SEED");
  console.log("----------------------------------");

  for (const franchise of franchises) {
    await prisma.franchise.upsert({
      where: {
        slug: franchise.slug,
      },
      update: {
        name: franchise.name,
        shortName: franchise.shortName,
      },
      create: franchise,
    });

    console.log(`Successfully seeded: ${franchise.shortName}`);
  }

  const total = await prisma.franchise.count();

  console.log("----------------------------------");
  console.log(`Total franchises in database: ${total}`);
  console.log("IPL franchise seeding completed!");
  console.log("----------------------------------");
}

main()
  .catch((error: unknown) => {
    console.error("Franchise seeding failed:", error);
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });