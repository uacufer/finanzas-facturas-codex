import Link from "next/link";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { categories as categoriesTable, expenses as expensesTable } from "@/db/schema";
import { getRequiredUser } from "@/lib/auth-user";
import { centsToEuro, toIsoDate } from "@/lib/format";
import { createExpenseAction, deleteExpenseAction, setCategoryBudgetAction } from "./actions";

type SearchParams = Promise<{
  from?: string;
  to?: string;
  categoryId?: string;
}>;

export default async function ExpensesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getRequiredUser();
  const params = await searchParams;

  const [expenseRows, categoryRows] = await Promise.all([
    db
      .select({
        id: expensesTable.id,
        expenseDate: expensesTable.expenseDate,
        merchant: expensesTable.merchant,
        status: expensesTable.status,
        totalCents: expensesTable.totalCents,
        categoryId: expensesTable.categoryId,
        categoryName: categoriesTable.name,
      })
      .from(expensesTable)
      .leftJoin(categoriesTable, eq(expensesTable.categoryId, categoriesTable.id))
      .where(
        and(
          eq(expensesTable.userId, user.id),
          params.from
            ? gte(expensesTable.expenseDate, new Date(`${params.from}T00:00:00.000Z`))
            : undefined,
          params.to
            ? lte(expensesTable.expenseDate, new Date(`${params.to}T23:59:59.999Z`))
            : undefined,
          params.categoryId ? eq(expensesTable.categoryId, params.categoryId) : undefined,
        ),
      )
      .orderBy(desc(expensesTable.expenseDate)),
    db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.userId, user.id))
      .orderBy(asc(categoriesTable.name)),
  ]);

  return (
    <section className="space-y-6">
      <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
        <h2 className="text-xl">Nuevo gasto manual</h2>
        <form action={createExpenseAction} className="mt-3 grid gap-3 md:grid-cols-3">
          <input className="text-input" name="merchant" placeholder="Comercio" required />
          <input className="text-input" name="expenseDate" type="date" required />
          <select className="select-input" name="categoryId" defaultValue="">
            <option value="">Sin categoría</option>
            {categoryRows.map((category) => (
              <option value={category.id} key={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <input className="text-input" name="total" placeholder="Total (EUR)" required />
          <input className="text-input" name="tax" placeholder="IVA (EUR)" required />
          <input className="text-input md:col-span-2" name="notes" placeholder="Notas" />
          <button className="btn-primary md:col-span-3" type="submit">
            Guardar gasto
          </button>
        </form>
      </article>

      <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
        <h2 className="text-xl">Filtros</h2>
        <form className="mt-3 grid gap-3 md:grid-cols-4">
          <input className="text-input" type="date" name="from" defaultValue={params.from} />
          <input className="text-input" type="date" name="to" defaultValue={params.to} />
          <select className="select-input" name="categoryId" defaultValue={params.categoryId ?? ""}>
            <option value="">Todas las categorías</option>
            {categoryRows.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">
            Aplicar filtros
          </button>
        </form>
      </article>

      <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
        <h2 className="text-xl">Presupuesto por categoría</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {categoryRows.map((category) => (
            <form key={category.id} action={setCategoryBudgetAction} className="rounded-lg border border-[var(--line)] p-3">
              <input type="hidden" name="categoryId" value={category.id} />
              <p className="font-semibold">{category.name}</p>
              <p className="label mt-1">Presupuesto mensual EUR</p>
              <div className="mt-2 flex gap-2">
                <input
                  className="text-input w-full"
                  name="monthlyBudget"
                  defaultValue={(category.monthlyBudgetCents ?? 0) / 100}
                />
                <button className="btn-secondary" type="submit">
                  Guardar
                </button>
              </div>
            </form>
          ))}
        </div>
      </article>

      <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
        <h2 className="text-xl">Listado de gastos</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="label">
              <tr>
                <th className="pb-2">Fecha</th>
                <th className="pb-2">Comercio</th>
                <th className="pb-2">Categoría</th>
                <th className="pb-2">Estado</th>
                <th className="pb-2">Total</th>
                <th className="pb-2">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {expenseRows.map((expense) => (
                <tr key={expense.id} className="border-t border-[var(--line)]">
                  <td className="py-2">{toIsoDate(expense.expenseDate)}</td>
                  <td className="py-2">{expense.merchant}</td>
                  <td className="py-2">{expense.categoryName ?? "Sin categoría"}</td>
                  <td className="py-2">{expense.status}</td>
                  <td className="py-2">{centsToEuro(expense.totalCents)}</td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      <Link className="btn-secondary !px-2 !py-1 text-xs" href={`/expenses/${expense.id}/edit`}>
                        Editar
                      </Link>
                      <form action={deleteExpenseAction.bind(null, expense.id)}>
                        <button type="submit" className="btn-secondary !px-2 !py-1 text-xs">
                          Eliminar
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {expenseRows.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">No hay gastos con los filtros actuales.</p>
          ) : null}
        </div>
      </article>
    </section>
  );
}
