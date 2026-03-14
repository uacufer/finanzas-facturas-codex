import type { CategoryType } from "@/db/schema";

export const defaultCategories = [
  { name: "Oficina", type: "DEDUCTIBLE", monthlyBudgetCents: 30000 },
  { name: "Software", type: "DEDUCTIBLE", monthlyBudgetCents: 50000 },
  { name: "Transporte", type: "DEDUCTIBLE", monthlyBudgetCents: 20000 },
  { name: "Dietas", type: "DEDUCTIBLE", monthlyBudgetCents: 25000 },
  { name: "Suministros", type: "DEDUCTIBLE", monthlyBudgetCents: 15000 },
  { name: "Otros", type: "NO_DEDUCTIBLE", monthlyBudgetCents: 10000 },
] satisfies { name: string; type: CategoryType; monthlyBudgetCents: number }[];
