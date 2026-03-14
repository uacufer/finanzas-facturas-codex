import Link from "next/link";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { getRequiredUser } from "@/lib/auth-user";
import { centsToEuro, toIsoDate } from "@/lib/format";
import { discardDraftAction, scanReceiptAction } from "./actions";
import { ScanUploadForm } from "./scan-upload-form";

type SearchParams = Promise<{ error?: string }>;

export default async function ScanPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getRequiredUser();
  const params = await searchParams;

  const scannedReceipts = await db
    .select()
    .from(expenses)
    .where(and(eq(expenses.userId, user.id), isNotNull(expenses.ocrRawJson)))
    .orderBy(desc(expenses.createdAt))
    .limit(10);

  return (
    <section className="grid gap-6 md:grid-cols-[1fr,1fr]">
      <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
        <h2 className="text-2xl">Escaneo OCR de recibos</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Sube ticket o factura en imagen o PDF. Si es PDF, se analiza la primera página y se guarda una vista previa.
        </p>
        {params.error ? (
          <p className="mt-3 rounded-md border border-[#d88f76] bg-[#fff1e8] px-3 py-2 text-sm text-[#8a2f15]">
            {params.error}
          </p>
        ) : null}
        <ScanUploadForm action={scanReceiptAction} />
      </article>

      <article className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
        <h2 className="text-2xl">Facturas escaneadas recientes</h2>
        <div className="mt-4 space-y-3">
          {scannedReceipts.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Aún no hay facturas escaneadas.</p>
          ) : (
            scannedReceipts.map((receipt) => (
              <div key={receipt.id} className="rounded-lg border border-[var(--line)] bg-[#fff9f2] p-3">
                <div className="grid gap-2 md:grid-cols-3">
                  <div>
                    <p className="label">Comercio</p>
                    <p className="font-semibold">{receipt.merchant}</p>
                  </div>
                  <div>
                    <p className="label">Fecha</p>
                    <p>{toIsoDate(receipt.expenseDate)}</p>
                  </div>
                  <div>
                    <p className="label">Total</p>
                    <p>{centsToEuro(receipt.totalCents)}</p>
                  </div>
                  <div>
                    <p className="label">Estado</p>
                    <p
                      className={
                        receipt.status === "CONFIRMED"
                          ? "font-semibold text-[#145a4a]"
                          : "font-semibold text-[#8a5a18]"
                      }
                    >
                      {receipt.status === "CONFIRMED" ? "Confirmada" : "Borrador"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-end gap-2">
                  {receipt.status === "DRAFT" ? (
                    <form action={discardDraftAction.bind(null, receipt.id)}>
                      <button
                        type="submit"
                        className="rounded-md border border-[#d58f85] bg-[#fff0ec] px-3 py-1.5 text-xs font-semibold text-[#9e2f22]"
                      >
                        Descartar
                      </button>
                    </form>
                  ) : null}
                  <Link className="btn-secondary !px-3 !py-1.5 text-xs" href={`/expenses/${receipt.id}/edit`}>
                    {receipt.status === "CONFIRMED" ? "Editar" : "Revisar y confirmar"}
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </article>
    </section>
  );
}
