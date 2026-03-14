import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, expenses } from "@/db/schema";
import { getRequiredUser } from "@/lib/auth-user";
import { toIsoDate } from "@/lib/format";
import { CategorySelectorWithModal } from "./category-selector-with-modal";
import { ReceiptImageZoom } from "./receipt-image-zoom";
import { updateExpenseAction } from "../../actions";

type Params = Promise<{ expenseId: string }>;

type OcrPayload = {
  detectedText?: string | null;
  merchant?: string;
  expenseDate?: string;
  subtotal?: number;
  tax?: number;
  total?: number;
  suggestedCategory?: string;
  confidence?: number;
  invoiceNumber?: string | null;
  notes?: string | null;
};

export default async function EditExpensePage({ params }: { params: Params }) {
  const user = await getRequiredUser();
  const { expenseId } = await params;

  const [expense, categoryRows] = await Promise.all([
    db.query.expenses.findFirst({
      where: and(eq(expenses.id, expenseId), eq(expenses.userId, user.id)),
    }),
    db
      .select()
      .from(categories)
      .where(eq(categories.userId, user.id))
      .orderBy(asc(categories.name)),
  ]);

  if (!expense) notFound();

  const ocrData: OcrPayload | null = (() => {
    if (!expense.ocrRawJson) return null;
    try {
      return JSON.parse(expense.ocrRawJson) as OcrPayload;
    } catch {
      return null;
    }
  })();

  const detectedText =
    ocrData?.detectedText?.trim() ||
    [
      `Comercio: ${expense.merchant}`,
      `Fecha: ${toIsoDate(expense.expenseDate)}`,
      `Total: ${(expense.totalCents / 100).toFixed(2)} EUR`,
      `IVA: ${(expense.taxCents / 100).toFixed(2)} EUR`,
    ].join("\n");

  const detectedLines = detectedText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  async function submit(formData: FormData) {
    "use server";
    await updateExpenseAction(expenseId, formData);
    redirect("/expenses");
  }

  return (
    <section className="space-y-4">
      {expense.receiptImagePath ? (
        <ReceiptImageZoom src={expense.receiptImagePath} alt={`Ticket ${expense.merchant}`} />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
          <p className="label">Texto detectado por IA</p>
          <h2 className="mt-1 text-xl">OCR ordenado</h2>

          <div className="mt-3 rounded-lg border border-[var(--line)] bg-[#fff9f2] p-3 text-sm">
            <p>
              <strong>Comercio:</strong> {ocrData?.merchant ?? expense.merchant}
            </p>
            <p>
              <strong>Fecha:</strong> {ocrData?.expenseDate ?? toIsoDate(expense.expenseDate)}
            </p>
            <p>
              <strong>Total:</strong>{" "}
              {typeof ocrData?.total === "number"
                ? `${ocrData.total.toFixed(2)} EUR`
                : `${(expense.totalCents / 100).toFixed(2)} EUR`}
            </p>
            <p>
              <strong>IVA:</strong>{" "}
              {typeof ocrData?.tax === "number"
                ? `${ocrData.tax.toFixed(2)} EUR`
                : `${(expense.taxCents / 100).toFixed(2)} EUR`}
            </p>
            <p>
              <strong>Factura:</strong> {ocrData?.invoiceNumber || "N/A"}
            </p>
            <p>
              <strong>Categoría sugerida:</strong> {ocrData?.suggestedCategory || "N/A"}
            </p>
            <p>
              <strong>Confianza:</strong>{" "}
              {typeof ocrData?.confidence === "number"
                ? `${Math.round(ocrData.confidence * 100)}%`
                : "N/A"}
            </p>
          </div>

          <div className="mt-3 rounded-lg border border-[var(--line)] bg-[#fffdf9] p-3">
            <p className="label">Líneas detectadas</p>
            <ol className="mt-2 max-h-72 list-decimal space-y-1 overflow-auto pl-5 font-mono text-sm">
              {detectedLines.map((line, index) => (
                <li key={`${index}-${line.slice(0, 12)}`}>{line}</li>
              ))}
            </ol>
          </div>
        </article>

        <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
          <p className="label">Resultado extraído</p>
          <h2 className="mt-1 text-xl">Revisión y edición</h2>

          {ocrData ? (
            <div className="mt-3 rounded-lg border border-[var(--line)] bg-[#fff9f2] p-3 text-sm">
              <p>
                <strong>Categoría sugerida:</strong> {ocrData.suggestedCategory ?? "N/A"}
              </p>
              <p>
                <strong>Confianza IA:</strong>{" "}
                {typeof ocrData.confidence === "number"
                  ? `${Math.round(ocrData.confidence * 100)}%`
                  : "N/A"}
              </p>
            </div>
          ) : null}

          <form action={submit} className="mt-4 grid gap-3">
            <label>
              <span className="label">Comercio</span>
              <input
                className="text-input mt-1 w-full"
                name="merchant"
                required
                defaultValue={expense.merchant}
              />
            </label>
            <label>
              <span className="label">Fecha</span>
              <input
                className="text-input mt-1 w-full"
                name="expenseDate"
                type="date"
                required
                defaultValue={toIsoDate(expense.expenseDate)}
              />
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label>
                <span className="label">Total EUR</span>
                <input
                  className="text-input mt-1 w-full"
                  name="total"
                  defaultValue={expense.totalCents / 100}
                />
              </label>
              <label>
                <span className="label">IVA EUR</span>
                <input
                  className="text-input mt-1 w-full"
                  name="tax"
                  defaultValue={expense.taxCents / 100}
                />
              </label>
            </div>
            <CategorySelectorWithModal
              categories={categoryRows}
              defaultValue={expense.categoryId ?? ""}
            />
            <label>
              <span className="label">Estado</span>
              <select className="select-input mt-1 w-full" name="status" defaultValue={expense.status}>
                <option value="DRAFT">DRAFT</option>
                <option value="CONFIRMED">CONFIRMED</option>
              </select>
            </label>
            <label>
              <span className="label">Notas</span>
              <textarea
                className="text-input mt-1 w-full"
                name="notes"
                defaultValue={expense.notes ?? ""}
              />
            </label>
            <div className="flex items-center justify-between">
              <Link
                href="/expenses"
                className="rounded-md border border-[#d58f85] bg-[#fff0ec] px-3 py-1.5 text-xs font-semibold text-[#9e2f22]"
              >
                Descartar
              </Link>
              <button className="btn-primary" type="submit">
                Guardar cambios
              </button>
            </div>
          </form>
        </article>
      </div>
    </section>
  );
}
