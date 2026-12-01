import type { TransactionType } from "@/lib/database.types";

export const OTHER_CATEGORY_NAME = "Lainnya";

export interface ExpenseCategoryDefinition {
  name: string;
  description: string;
  icon: string;
  color: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategoryDefinition[] = [
  {
    name: "Perlengkapan & Seragam",
    description: "Baju bola/jersey tim, ban kapten, kaos kaki, rompi, spanduk",
    icon: "shopping",
    color: "bg-chart-3",
  },
  {
    name: "Administrasi & Regulasi",
    description: "Pendaftaran turnamen, uang jaminan tanding, denda kartu",
    icon: "bills",
    color: "bg-chart-5",
  },
  {
    name: "Konsumsi & Logistik",
    description: "Makanan berat, air mineral/galon/teh, rokok tim/official, buah",
    icon: "food",
    color: "bg-chart-1",
  },
  {
    name: "Honorarium Pemain",
    description: "Bayaran pemain luar/cabutan, uang saku, bonus tanding",
    icon: "health",
    color: "bg-chart-2",
  },
  {
    name: "Operasional, Medis & Transport",
    description: "Bensin/BBM, sewa/operasional motor, perban/taping, medis P3K",
    icon: "transport",
    color: "bg-chart-4",
  },
];

export const TRANSACTION_CATEGORIES: Record<TransactionType, string[]> = {
  expense: [...EXPENSE_CATEGORIES.map((item) => item.name), OTHER_CATEGORY_NAME],
  income: ["Iuran Tim", "Kas Masuk", "Sponsor / Donatur", "Hadiah Turnamen", OTHER_CATEGORY_NAME],
  transfer: ["Transfer"],
};

export function findExpenseCategory(name: string): ExpenseCategoryDefinition | undefined {
  return EXPENSE_CATEGORIES.find((item) => item.name === name);
}
