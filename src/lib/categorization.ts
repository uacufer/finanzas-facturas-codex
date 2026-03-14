const merchantRules: Record<string, string> = {
  amazon: "Oficina",
  adobe: "Software",
  microsoft: "Software",
  renfe: "Transporte",
  repsol: "Transporte",
  glovo: "Dietas",
  mercadona: "Dietas",
  leroy: "Suministros",
};

export function fallbackCategoryName(merchant: string) {
  const normalized = merchant.toLowerCase();
  const match = Object.entries(merchantRules).find(([key]) =>
    normalized.includes(key),
  );
  return match?.[1] ?? "Otros";
}
