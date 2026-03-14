import Link from "next/link";
import { ReactNode } from "react";
import { signOut } from "@/auth";
import { getRequiredUser } from "@/lib/auth-user";

const navItems = [
  { href: "/dashboard", label: "Resumen" },
  { href: "/scan", label: "Escanear" },
  { href: "/expenses", label: "Gastos" },
  { href: "/reports", label: "Reportes" },
];

async function logoutAction() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getRequiredUser();

  return (
    <div className="grain min-h-screen px-4 py-6 md:px-8">
      <div className="app-shell mx-auto max-w-6xl rounded-2xl p-4 md:p-6">
        <header className="mb-8 flex flex-col gap-4 border-b border-[var(--line)] pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="label">GastosOCR</p>
            <h1 className="text-2xl md:text-3xl">Control Fiscal de Gastos</h1>
            <p className="text-sm text-[var(--muted)]">{user.email}</p>
          </div>
          <form action={logoutAction}>
            <button className="btn-secondary" type="submit">
              Cerrar sesión
            </button>
          </form>
        </header>
        <div className="mb-8 flex flex-wrap gap-2">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="btn-secondary text-sm">
              {item.label}
            </Link>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
