import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { budgetAlerts, categories, expenses } from "@/db/schema";

export async function ensureBudgetAlerts(userId: string, month: string) {
  const monthStart = new Date(`${month}-01T00:00:00.000Z`);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

  const userCategories = await db
    .select({
      id: categories.id,
      name: categories.name,
      monthlyBudgetCents: categories.monthlyBudgetCents,
    })
    .from(categories)
    .where(eq(categories.userId, userId));

  const groupedExpenses = await db
    .select({
      categoryId: expenses.categoryId,
      totalCents: sql<number>`coalesce(sum(${expenses.totalCents}), 0)`,
    })
    .from(expenses)
    .where(
      and(
        eq(expenses.userId, userId),
        eq(expenses.status, "CONFIRMED"),
        gte(expenses.expenseDate, monthStart),
        lt(expenses.expenseDate, monthEnd),
      ),
    )
    .groupBy(expenses.categoryId);

  const totalSpent = groupedExpenses.reduce((sum, expense) => sum + expense.totalCents, 0);
  const totalBudget = userCategories.reduce(
    (sum, category) => sum + (category.monthlyBudgetCents ?? 0),
    0,
  );

  for (const category of userCategories) {
    if (!category.monthlyBudgetCents || category.monthlyBudgetCents <= 0) continue;
    const spending =
      groupedExpenses.find((expense) => expense.categoryId === category.id)?.totalCents ?? 0;
    const percentage = Math.round((spending / category.monthlyBudgetCents) * 100);
    if (percentage >= 80) {
      await createAlertIfMissing({
        userId,
        month,
        scopeKey: category.id,
        categoryId: category.id,
        thresholdPct: 80,
        message: `La categoría ${category.name} está al ${percentage}% del presupuesto mensual.`,
      });
    }
    if (percentage >= 100) {
      await createAlertIfMissing({
        userId,
        month,
        scopeKey: category.id,
        categoryId: category.id,
        thresholdPct: 100,
        message: `Has superado el presupuesto de ${category.name} (${percentage}%).`,
      });
    }
  }

  if (totalBudget > 0) {
    const totalPct = Math.round((totalSpent / totalBudget) * 100);
    if (totalPct >= 80) {
      await createAlertIfMissing({
        userId,
        month,
        scopeKey: "ALL",
        categoryId: null,
        thresholdPct: 80,
        message: `Gasto total mensual al ${totalPct}% del presupuesto agregado.`,
      });
    }
    if (totalPct >= 100) {
      await createAlertIfMissing({
        userId,
        month,
        scopeKey: "ALL",
        categoryId: null,
        thresholdPct: 100,
        message: `Has superado el presupuesto mensual agregado (${totalPct}%).`,
      });
    }
  }
}

export async function listMonthAlerts(userId: string, month: string) {
  return db
    .select({
      id: budgetAlerts.id,
      message: budgetAlerts.message,
      triggeredAt: budgetAlerts.triggeredAt,
    })
    .from(budgetAlerts)
    .where(and(eq(budgetAlerts.userId, userId), eq(budgetAlerts.month, month)))
    .orderBy(desc(budgetAlerts.triggeredAt))
    .limit(8);
}

async function createAlertIfMissing({
  userId,
  month,
  scopeKey,
  categoryId,
  thresholdPct,
  message,
}: {
  userId: string;
  month: string;
  scopeKey: string;
  categoryId: string | null;
  thresholdPct: number;
  message: string;
}) {
  const existing = await db.query.budgetAlerts.findFirst({
    where: and(
      eq(budgetAlerts.userId, userId),
      eq(budgetAlerts.month, month),
      eq(budgetAlerts.scopeKey, scopeKey),
      eq(budgetAlerts.thresholdPct, thresholdPct),
    ),
  });

  if (!existing) {
    await db.insert(budgetAlerts).values({
      id: randomUUID(),
      userId,
      month,
      scopeKey,
      categoryId,
      thresholdPct,
      message,
      triggeredAt: new Date(),
      isRead: false,
    });
  }
}
