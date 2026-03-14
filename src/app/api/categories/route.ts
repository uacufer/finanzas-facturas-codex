import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/db";
import { categories } from "@/db/schema";

type CategoryBody = {
  name?: string;
  type?: "DEDUCTIBLE" | "NO_DEDUCTIBLE";
  monthlyBudgetCents?: number | null;
};

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as CategoryBody;
  const name = (body.name ?? "").trim();
  const type = body.type ?? "NO_DEDUCTIBLE";
  const monthlyBudgetCents = body.monthlyBudgetCents ?? null;

  if (!name) {
    return NextResponse.json({ error: "Nombre de categoría obligatorio." }, { status: 400 });
  }

  const existing = await db.query.categories.findFirst({
    where: and(eq(categories.userId, userId), eq(categories.name, name)),
  });
  if (existing) {
    return NextResponse.json({ error: "La categoría ya existe." }, { status: 409 });
  }

  const id = randomUUID();
  await db.insert(categories).values({
    id,
    userId,
    name,
    type,
    monthlyBudgetCents,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json(
    {
      category: { id, name, type, monthlyBudgetCents },
    },
    { status: 201 },
  );
}
