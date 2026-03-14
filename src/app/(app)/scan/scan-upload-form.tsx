"use client";

import { useFormStatus } from "react-dom";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
};

export function ScanUploadForm({ action }: Props) {
  return (
    <form action={action} className="mt-4 space-y-3">
      <input
        className="text-input w-full"
        type="file"
        name="receipt"
        accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
        required
      />
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <div className="space-y-2">
      <button className="btn-primary w-full disabled:opacity-70" type="submit" disabled={pending}>
        {pending ? "Procesando documento..." : "Escanear y extraer datos"}
      </button>
      {pending ? (
        <div className="rounded-md border border-[#8eb6a6] bg-[#eaf8f2] px-3 py-2 text-sm text-[#145a4a]">
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#145a4a] border-t-transparent" />
            Procesando documento. Te llevaremos directamente a revisar la factura al terminar.
          </span>
        </div>
      ) : null}
    </div>
  );
}
