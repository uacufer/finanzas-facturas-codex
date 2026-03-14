type CanvasModule = typeof import("@napi-rs/canvas");
type PdfJsModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

export async function convertPdfFirstPageToPng(pdfBuffer: Buffer) {
  const canvasModule = (await import("@napi-rs/canvas")) as CanvasModule;
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as PdfJsModule;
  const globalObj = globalThis as Record<string, unknown>;

  if (!("DOMMatrix" in globalObj)) globalObj.DOMMatrix = canvasModule.DOMMatrix;
  if (!("ImageData" in globalObj)) globalObj.ImageData = canvasModule.ImageData;
  if (!("Path2D" in globalObj)) globalObj.Path2D = canvasModule.Path2D;

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(pdfBuffer),
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
  });

  const document = await loadingTask.promise;
  if (document.numPages < 1) {
    throw new Error("El PDF no contiene páginas.");
  }

  const page = await document.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = canvasModule.createCanvas(
    Math.ceil(viewport.width),
    Math.ceil(viewport.height),
  );
  const context = canvas.getContext("2d");

  await page.render({
    canvas: canvas as unknown as HTMLCanvasElement,
    canvasContext: context as unknown as CanvasRenderingContext2D,
    viewport,
  }).promise;

  await page.cleanup();
  await document.cleanup();
  await document.destroy();

  return canvas.toBuffer("image/png");
}
