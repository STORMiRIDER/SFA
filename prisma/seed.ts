import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Seed administrator skipped: SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are not set.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { active: true },
    create: {
      email: email.toLowerCase(),
      name: "Administrator SFA",
      passwordHash,
      role: "ADMIN",
      accessLevel: 10,
      active: true,
    },
  });
  console.log(`Seed administrator ready: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
