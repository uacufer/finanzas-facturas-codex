import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { categories, users } from "@/db/schema";
import { defaultCategories } from "@/lib/default-categories";

async function main() {
  const email = "demo@finanzas.local";
  const demoUser = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  let demoUserId = demoUser?.id;

  if (!demoUserId) {
    demoUserId = randomUUID();
    await db.insert(users).values({
      id: demoUserId,
      email,
      name: "Usuario Demo",
      emailVerified: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  for (const category of defaultCategories) {
    const existing = await db.query.categories.findFirst({
      where: and(eq(categories.userId, demoUserId), eq(categories.name, category.name)),
    });
    if (!existing) {
      await db.insert(categories).values({
        id: randomUUID(),
        userId: demoUserId,
        name: category.name,
        type: category.type,
        monthlyBudgetCents: category.monthlyBudgetCents,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
