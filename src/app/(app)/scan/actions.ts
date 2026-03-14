"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { getRequiredUser } from "@/lib/auth-user";
import { scanAndStoreReceipt } from "@/lib/scan-receipt";

export async function scanReceiptAction(formData: FormData) {
  const user = await getRequiredUser();
  const file = formData.get("receipt");

  if (!(file instanceof File) || file.size === 0) {
    redirect("/scan?error=Archivo%20no%20válido.");
  }

  let expenseId: string;
  try {
    const result = await scanAndStoreReceipt(user.id, file);
    expenseId = result.expenseId;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo procesar el archivo.";
    return redirect(`/scan?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/scan");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return redirect(`/expenses/${expenseId}/edit`);
}

export async function discardDraftAction(expenseId: string) {
  const user = await getRequiredUser();

  await db
    .delete(expenses)
    .where(
      and(
        eq(expenses.id, expenseId),
        eq(expenses.userId, user.id),
        eq(expenses.status, "DRAFT"),
      ),
    );

  revalidatePath("/scan");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}
