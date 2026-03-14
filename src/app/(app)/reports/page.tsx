import { toIsoDate } from "@/lib/format";

export default function ReportsPage() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  return (
    <section className="rounded-xl border border-[var(--line)] bg-[#fffdf9] p-4">
      <h2 className="text-2xl">Exportación fiscal España (CSV)</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Formato orientativo para demo. No sustituye asesoría fiscal profesional.
      </p>

      <form action="/api/reports/tax" method="get" className="mt-5 grid gap-3 md:grid-cols-3">
        <label>
          <span className="label">Desde</span>
          <input className="text-input mt-1 w-full" type="date" name="from" defaultValue={toIsoDate(start)} />
        </label>
        <label>
          <span className="label">Hasta</span>
          <input className="text-input mt-1 w-full" type="date" name="to" defaultValue={toIsoDate(now)} />
        </label>
        <input type="hidden" name="format" value="csv" />
        <button className="btn-primary mt-6 md:mt-auto" type="submit">
          Descargar CSV fiscal
        </button>
      </form>
    </section>
  );
}
