"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { categories, expenses, type ExpenseStatus } from "@/db/schema";
import { getRequiredUser } from "@/lib/auth-user";
import { euroToCents } from "@/lib/format";

export async function createExpenseAction(formData: FormData) {
  const user = await getRequiredUser();
  const merchant = String(formData.get("merchant") ?? "").trim();
  const total = String(formData.get("total") ?? "0");
  const tax = String(formData.get("tax") ?? "0");
  const date = String(formData.get("expenseDate") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();

  if (!merchant || !date) return;

  const totalCents = euroToCents(total);
  const taxCents = euroToCents(tax);
  const subtotalCents = Math.max(totalCents - taxCents, 0);

  await db.insert(expenses).values({
    id: randomUUID(),
    userId: user.id,
    merchant,
    expenseDate: new Date(`${date}T12:00:00.000Z`),
    totalCents,
    taxCents,
    subtotalCents,
    notes: notes || null,
    categoryId: categoryId || null,
    status: "CONFIRMED",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function updateExpenseAction(expenseId: string, formData: FormData) {
  const user = await getRequiredUser();
  const merchant = String(formData.get("merchant") ?? "").trim();
  const totalCents = euroToCents(String(formData.get("total") ?? "0"));
  const taxCents = euroToCents(String(formData.get("tax") ?? "0"));
  const date = String(formData.get("expenseDate") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const status = String(formData.get("status") ?? "DRAFT") as ExpenseStatus;
  const notes = String(formData.get("notes") ?? "").trim();

  await db
    .update(expenses)
    .set({
      merchant,
      expenseDate: new Date(`${date}T12:00:00.000Z`),
      categoryId: categoryId || null,
      totalCents,
      taxCents,
      subtotalCents: Math.max(totalCents - taxCents, 0),
      notes: notes || null,
      status,
      updatedAt: new Date(),
    })
    .where(and(eq(expenses.id, expenseId), eq(expenses.userId, user.id)));

  revalidatePath("/expenses");
  revalidatePath(`/expenses/${expenseId}/edit`);
  revalidatePath("/dashboard");
}

export async function deleteExpenseAction(expenseId: string) {
  const user = await getRequiredUser();
  await db
    .delete(expenses)
    .where(and(eq(expenses.id, expenseId), eq(expenses.userId, user.id)));
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function setCategoryBudgetAction(formData: FormData) {
  const user = await getRequiredUser();
  const categoryId = String(formData.get("categoryId") ?? "");
  const budget = String(formData.get("monthlyBudget") ?? "");
  const monthlyBudgetCents = budget ? euroToCents(budget) : null;

  await db
    .update(categories)
    .set({ monthlyBudgetCents, updatedAt: new Date() })
    .where(and(eq(categories.id, categoryId), eq(categories.userId, user.id)));

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}
