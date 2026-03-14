import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, expenses } from "@/db/schema";
import { fallbackCategoryName } from "@/lib/categorization";
import { extractReceiptDataFromImage } from "@/lib/ocr";
import { convertPdfFirstPageToPng } from "@/lib/pdf-to-image";

export async function scanAndStoreReceipt(userId: string, file: File) {
  if (file.size === 0) {
    throw new Error("Archivo no válido.");
  }

  const buffer: Buffer = Buffer.from(await file.arrayBuffer());
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const baseName = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const fileName = `${baseName}.${ext}`;
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(path.join(uploadsDir, fileName), buffer);

  const inputIsPdf = file.type === "application/pdf" || ext === "pdf";
  let ocrImageBuffer: Buffer = buffer;
  let ocrMimeType = file.type || "image/jpeg";
  let receiptImagePath = `/uploads/${fileName}`;

  if (inputIsPdf) {
    ocrImageBuffer = await convertPdfFirstPageToPng(buffer);
    ocrMimeType = "image/png";
    const previewName = `${baseName}-page1.png`;
    await writeFile(path.join(uploadsDir, previewName), ocrImageBuffer);
    receiptImagePath = `/uploads/${previewName}`;
  }

  const dataUrl = `data:${ocrMimeType};base64,${ocrImageBuffer.toString("base64")}`;
  const extracted = await extractReceiptDataFromImage(dataUrl);

  const suggestedName = extracted.suggestedCategory || fallbackCategoryName(extracted.merchant);
  const category = await db.query.categories.findFirst({
    where: and(eq(categories.userId, userId), eq(categories.name, suggestedName)),
  });

  const totalCents = Math.round(extracted.total * 100);
  const taxCents = Math.round(extracted.tax * 100);
  const subtotalCents = Math.max(totalCents - taxCents, 0);

  const expenseId = randomUUID();
  await db.insert(expenses).values({
      id: expenseId,
      userId,
      categoryId: category?.id ?? null,
      merchant: extracted.merchant,
      invoiceNumber: extracted.invoiceNumber || null,
      expenseDate: new Date(`${extracted.expenseDate}T12:00:00.000Z`),
      currency: extracted.currency || "EUR",
      subtotalCents,
      taxCents,
      totalCents,
      notes: extracted.notes || null,
      receiptImagePath,
      ocrRawJson: JSON.stringify(extracted),
      status: "DRAFT",
      createdAt: new Date(),
      updatedAt: new Date(),
  });

  return { expenseId, extracted };
}
