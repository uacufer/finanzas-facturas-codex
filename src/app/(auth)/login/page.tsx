import { signIn } from "@/auth";

async function loginAction(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return;

  await signIn("email", { email, redirectTo: "/dashboard" });
}

export default function LoginPage() {
  return (
    <main className="grain flex min-h-screen items-center justify-center px-4 py-12">
      <section className="app-shell w-full max-w-md rounded-2xl p-8">
        <p className="label">Demo España</p>
        <h1 className="mt-2 text-3xl font-semibold">Acceso a GastosOCR</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Introduce tu email y enviaremos un magic link. Si no hay SMTP configurado, el enlace se imprime en consola.
        </p>

        <form action={loginAction} className="mt-6 space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <input
              name="email"
              type="email"
              required
              placeholder="tu@email.com"
              className="text-input mt-1 w-full"
            />
          </label>
          <button type="submit" className="btn-primary w-full">
            Enviar enlace de acceso
          </button>
        </form>
      </section>
    </main>
  );
}
