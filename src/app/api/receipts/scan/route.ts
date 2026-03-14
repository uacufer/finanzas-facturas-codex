import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { scanAndStoreReceipt } from "@/lib/scan-receipt";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("receipt");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Archivo no válido" }, { status: 400 });
    }
    const result = await scanAndStoreReceipt(session.user.id, file);
    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error OCR",
      },
      { status: 500 },
    );
  }
}
