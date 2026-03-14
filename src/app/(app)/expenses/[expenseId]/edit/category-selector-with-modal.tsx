"use client";

import { useMemo, useRef, useState } from "react";

type Category = {
  id: string;
  name: string;
  type: "DEDUCTIBLE" | "NO_DEDUCTIBLE";
};

type Props = {
  categories: Category[];
  defaultValue: string;
};

const ADD_NEW = "__add_new__";

export function CategorySelectorWithModal({ categories, defaultValue }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [localCategories, setLocalCategories] = useState(categories);
  const [selected, setSelected] = useState(defaultValue);
  const [name, setName] = useState("");
  const [type, setType] = useState<"DEDUCTIBLE" | "NO_DEDUCTIBLE">("NO_DEDUCTIBLE");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sorted = useMemo(
    () => [...localCategories].sort((a, b) => a.name.localeCompare(b.name, "es")),
    [localCategories],
  );

  const openDialog = () => {
    setError("");
    setName("");
    setType("NO_DEDUCTIBLE");
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    dialogRef.current?.close();
  };

  const onSelectChange = (value: string) => {
    if (value === ADD_NEW) {
      openDialog();
      return;
    }
    setSelected(value);
  };

  const createCategory = async () => {
    if (!name.trim()) {
      setError("Introduce un nombre.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        category?: Category;
      };
      if (!response.ok || !payload.category) {
        setError(payload.error ?? "No se pudo crear la categoría.");
        return;
      }

      setLocalCategories((prev) => [...prev, payload.category!]);
      setSelected(payload.category.id);
      closeDialog();
    } catch {
      setError("Error de red al crear categoría.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <label>
        <span className="label">Categoría</span>
        <select
          className="select-input mt-1 w-full"
          name="categoryId"
          value={selected}
          onChange={(event) => onSelectChange(event.target.value)}
        >
          <option value="">Sin categoría</option>
          {sorted.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
          <option value={ADD_NEW}>+ Añadir categoría</option>
        </select>
      </label>

      <dialog ref={dialogRef} className="w-full max-w-md rounded-xl border border-[var(--line)] p-0">
        <div className="bg-[#fffdf9] p-4">
          <p className="label">Nueva categoría</p>
          <h3 className="mt-1 text-xl">Añadir categoría</h3>

          <div className="mt-4 space-y-3">
            <label className="block">
              <span className="label">Nombre</span>
              <input
                className="text-input mt-1 w-full"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ej. Marketing"
              />
            </label>
            <label className="block">
              <span className="label">Tipo fiscal</span>
              <select
                className="select-input mt-1 w-full"
                value={type}
                onChange={(event) =>
                  setType(event.target.value as "DEDUCTIBLE" | "NO_DEDUCTIBLE")
                }
              >
                <option value="NO_DEDUCTIBLE">NO_DEDUCTIBLE</option>
                <option value="DEDUCTIBLE">DEDUCTIBLE</option>
              </select>
            </label>
            {error ? (
              <p className="rounded-md border border-[#d88f76] bg-[#fff1e8] px-3 py-2 text-sm text-[#8a2f15]">
                {error}
              </p>
            ) : null}
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={closeDialog}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={createCategory}
              disabled={saving}
            >
              {saving ? "Guardando..." : "Guardar categoría"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
