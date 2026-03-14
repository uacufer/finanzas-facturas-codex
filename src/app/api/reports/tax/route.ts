import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { categories, expenses } from "@/db/schema";

export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const from = request.nextUrl.searchParams.get("from");
  const to = request.nextUrl.searchParams.get("to");
  const format = request.nextUrl.searchParams.get("format");

  if (!from || !to || format !== "csv") {
    return NextResponse.json({ error: "Parámetros inválidos" }, { status: 400 });
  }

  const fromDate = new Date(`${from}T00:00:00.000Z`);
  const toDate = new Date(`${to}T23:59:59.999Z`);

  const expenseRows = await db
    .select({
      expenseDate: expenses.expenseDate,
      merchant: expenses.merchant,
      invoiceNumber: expenses.invoiceNumber,
      subtotalCents: expenses.subtotalCents,
      taxCents: expenses.taxCents,
      totalCents: expenses.totalCents,
      categoryName: categories.name,
      categoryType: categories.type,
    })
    .from(expenses)
    .leftJoin(categories, eq(expenses.categoryId, categories.id))
    .where(
      and(
        eq(expenses.userId, userId),
        eq(expenses.status, "CONFIRMED"),
        gte(expenses.expenseDate, fromDate),
        lte(expenses.expenseDate, toDate),
      ),
    )
    .orderBy(asc(expenses.expenseDate));

  let subtotal = 0;
  let taxes = 0;
  let total = 0;

  const header = [
    "fecha",
    "proveedor",
    "nif_proveedor",
    "numero_factura",
    "base_imponible_eur",
    "iva_eur",
    "total_eur",
    "categoria",
    "deducible",
  ];

  const rows = expenseRows.map((expense) => {
    subtotal += expense.subtotalCents;
    taxes += expense.taxCents;
    total += expense.totalCents;

    return [
      expense.expenseDate.toISOString().slice(0, 10),
      sanitize(expense.merchant),
      "",
      sanitize(expense.invoiceNumber ?? ""),
      (expense.subtotalCents / 100).toFixed(2),
      (expense.taxCents / 100).toFixed(2),
      (expense.totalCents / 100).toFixed(2),
      sanitize(expense.categoryName ?? "Sin categoría"),
      expense.categoryType === "DEDUCTIBLE" ? "SI" : "NO",
    ];
  });

  rows.push(["", "", "", "TOTALES", (subtotal / 100).toFixed(2), (taxes / 100).toFixed(2), (total / 100).toFixed(2), "", ""]);

  const csvContent = [header, ...rows].map((row) => row.join(",")).join("\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reporte-fiscal-${from}-${to}.csv"`,
    },
  });
}

function sanitize(value: string) {
  const escaped = value.replaceAll('"', '""');
  return `"${escaped}"`;
}
