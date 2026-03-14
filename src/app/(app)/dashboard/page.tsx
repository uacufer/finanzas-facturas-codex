import { startOfMonth } from "date-fns";
import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { categories, expenses } from "@/db/schema";
import { getRequiredUser } from "@/lib/auth-user";
import { centsToEuro } from "@/lib/format";
import { ensureBudgetAlerts, listMonthAlerts } from "@/lib/budget";

export default async function DashboardPage() {
  const user = await getRequiredUser();
  const monthDate = startOfMonth(new Date());
  const month = monthDate.toISOString().slice(0, 7);
  const monthEnd = new Date(monthDate);
  monthEnd.setMonth(monthEnd.getMonth() + 1);

  await ensureBudgetAlerts(user.id, month);

  const [monthExpenses, draftRows, alerts, categoryRows, confirmedByCategoryRows] =
    await Promise.all([
      db
        .select({
          totalCents: expenses.totalCents,
          status: expenses.status,
        })
        .from(expenses)
        .where(
          and(
            eq(expenses.userId, user.id),
            gte(expenses.expenseDate, monthDate),
            lt(expenses.expenseDate, monthEnd),
          ),
        ),
      db
        .select({ id: expenses.id })
        .from(expenses)
        .where(and(eq(expenses.userId, user.id), eq(expenses.status, "DRAFT"))),
      listMonthAlerts(user.id, month),
      db
        .select({
          id: categories.id,
          name: categories.name,
          monthlyBudgetCents: categories.monthlyBudgetCents,
        })
        .from(categories)
        .where(eq(categories.userId, user.id)),
      db
        .select({
          categoryId: expenses.categoryId,
          totalCents: expenses.totalCents,
        })
        .from(expenses)
        .where(
          and(
            eq(expenses.userId, user.id),
            eq(expenses.status, "CONFIRMED"),
            gte(expenses.expenseDate, monthDate),
            lt(expenses.expenseDate, monthEnd),
          ),
        ),
    ]);

  const totalMonth = monthExpenses.reduce((sum, row) => sum + row.totalCents, 0);
  const confirmedCount = monthExpenses.filter((row) => row.status === "CONFIRMED").length;
  const draftCount = draftRows.length;

  return (
    <section className="space-y-6">
      <div className="grid gap-3 md:grid-cols-3">
        <article className="kpi rounded-xl p-4">
          <p className="label">Gasto del mes</p>
          <p className="mt-1 text-3xl">{centsToEuro(totalMonth)}</p>
        </article>
        <article className="kpi rounded-xl p-4">
          <p className="label">Gastos confirmados</p>
          <p className="mt-1 text-3xl">{confirmedCount}</p>
        </article>
        <article className="kpi rounded-xl p-4">
          <p className="label">Borradores OCR</p>
          <p className="mt-1 text-3xl">{draftCount}</p>
        </article>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
          <h2 className="text-xl">Presupuesto por categoría</h2>
          <div className="mt-4 space-y-3">
            {categoryRows.map((category) => {
              const spent = confirmedByCategoryRows
                .filter((expense) => expense.categoryId === category.id)
                .reduce((sum, expense) => sum + expense.totalCents, 0);
              const budget = category.monthlyBudgetCents ?? 0;
              const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;

              return (
                <div key={category.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{category.name}</span>
                    <span>{centsToEuro(spent)} / {budget > 0 ? centsToEuro(budget) : "Sin límite"}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#ead9c4]">
                    <div
                      className="h-full bg-[var(--accent)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
          <h2 className="text-xl">Alertas in-app</h2>
          <div className="mt-4 space-y-2">
            {alerts.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Sin alertas para este mes.</p>
            ) : (
              alerts.map((alert) => (
                <article key={alert.id} className="alert-box">
                  <p className="text-sm">{alert.message}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
