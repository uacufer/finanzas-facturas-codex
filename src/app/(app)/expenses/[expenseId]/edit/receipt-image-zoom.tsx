"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src: string;
  alt: string;
};

export function ReceiptImageZoom({ src, alt }: Props) {
  const [zoom, setZoom] = useState(1);

  return (
    <article className="overflow-hidden rounded-xl border border-[var(--line)] bg-[#fffdf9]">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2">
        <p className="label">Imagen factura/ticket</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary !px-2 !py-1 text-xs"
            onClick={() => setZoom((value) => Math.max(1, Number((value - 0.25).toFixed(2))))}
          >
            -
          </button>
          <span className="label">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="btn-secondary !px-2 !py-1 text-xs"
            onClick={() => setZoom((value) => Math.min(3, Number((value + 0.25).toFixed(2))))}
          >
            +
          </button>
          <button
            type="button"
            className="btn-secondary !px-2 !py-1 text-xs"
            onClick={() => setZoom(1)}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="relative h-72 w-full overflow-auto bg-[#f7efe5] md:h-96">
        <div
          className="relative h-full w-full origin-top-left transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          <Image src={src} alt={alt} fill className="object-contain" />
        </div>
      </div>
    </article>
  );
}
