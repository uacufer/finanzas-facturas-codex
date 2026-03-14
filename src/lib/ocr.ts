import { z } from "zod";
import OpenAI from "openai";

const receiptSchema = z.object({
  detectedText: z.string(),
  merchant: z.string().min(1),
  invoiceNumber: z.string().nullable(),
  expenseDate: z.string().min(1),
  currency: z.string().default("EUR"),
  subtotal: z.number().min(0),
  tax: z.number().min(0),
  total: z.number().min(0),
  suggestedCategory: z.string().min(1),
  confidence: z.number().min(0).max(1),
  notes: z.string().nullable(),
});

export type ReceiptExtraction = z.infer<typeof receiptSchema>;

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "merchant",
    "detectedText",
    "expenseDate",
    "currency",
    "subtotal",
    "tax",
    "total",
    "suggestedCategory",
    "confidence",
    "invoiceNumber",
    "notes",
  ],
  properties: {
    detectedText: {
      type: "string",
      description: "Texto OCR completo detectado en el ticket/factura.",
    },
    merchant: { type: "string" },
    invoiceNumber: { type: ["string", "null"] },
    expenseDate: { type: "string", description: "Fecha en formato YYYY-MM-DD" },
    currency: { type: "string" },
    subtotal: { type: "number" },
    tax: { type: "number" },
    total: { type: "number" },
    suggestedCategory: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    notes: { type: ["string", "null"] },
  },
} as const;

export async function extractReceiptDataFromImage(imageDataUrl: string) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY no configurada.");
  }

  const mimeTypeMatch = imageDataUrl.match(/^data:([^;]+);base64,/);
  const mimeType = mimeTypeMatch?.[1] ?? "";
  if (!mimeType.startsWith("image/")) {
    throw new Error(
      `Formato no compatible para OCR (${mimeType || "desconocido"}).`,
    );
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_VISION_MODEL ?? "gpt-4.1-mini";

  const response = await client.responses.create({
    model,
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text:
              "Extrae los datos del ticket/factura para una app de gastos en España. " +
              "Devuelve fecha en YYYY-MM-DD, cantidades numéricas en EUR y el texto OCR completo en detectedText.",
          },
          {
            type: "input_image",
            image_url: imageDataUrl,
            detail: "high",
          },
        ],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "expense_receipt",
        schema: jsonSchema,
        strict: true,
      },
    },
  });

  const parsed = JSON.parse(response.output_text || "{}");
  return receiptSchema.parse(parsed);
}
