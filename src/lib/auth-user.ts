import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { auth } from "@/auth";
import { db } from "@/db";
import { categories, users } from "@/db/schema";
import { defaultCategories } from "@/lib/default-categories";

export async function getRequiredUser() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    redirect("/login");
  }

  const existingCategory = await db.query.categories.findFirst({
    where: eq(categories.userId, user.id),
  });

  if (!existingCategory) {
    await db.insert(categories).values(
      defaultCategories.map((category) => ({
        id: randomUUID(),
        ...category,
        userId: user.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    );
  }

  return { id: user.id, email: user.email, name: user.name };
}
