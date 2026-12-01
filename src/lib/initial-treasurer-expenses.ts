export interface InitialTreasurerExpenseItem {
  occurredOn: string;
  amount: number;
  category:
    | "Perlengkapan & Seragam"
    | "Administrasi & Regulasi"
    | "Konsumsi & Logistik"
    | "Honorarium Pemain"
    | "Operasional, Medis & Transport";
  note: string;
}

export const INITIAL_TREASURER_ACCOUNT = {
  name: "Kas Bendahara",
  type: "cash" as const,
  initialBalance: 0,
  subtitle: "Kas tunai bendahara Alumni PATAPARI 2019",
};

export const INITIAL_TREASURER_EXPENSES: readonly InitialTreasurerExpenseItem[] = [
  // Pengeluaran 1 (10/11/2026) — Subtotal: Rp 5.155.000
  {
    occurredOn: "2026-11-10",
    amount: 3_400_000,
    category: "Perlengkapan & Seragam",
    note: "Uang baju bola",
  },
  {
    occurredOn: "2026-11-10",
    amount: 1_000_000,
    category: "Administrasi & Regulasi",
    note: "Uang pendaftaran",
  },
  {
    occurredOn: "2026-11-10",
    amount: 20_000,
    category: "Operasional, Medis & Transport",
    note: "Harga bensin Tagi Tanati",
  },
  {
    occurredOn: "2026-11-10",
    amount: 100_000,
    category: "Operasional, Medis & Transport",
    note: "Harga motor",
  },
  {
    occurredOn: "2026-11-10",
    amount: 150_000,
    category: "Konsumsi & Logistik",
    note: "Harga makan",
  },
  {
    occurredOn: "2026-11-10",
    amount: 90_000,
    category: "Perlengkapan & Seragam",
    note: "Harga spanduk",
  },
  {
    occurredOn: "2026-11-10",
    amount: 100_000,
    category: "Operasional, Medis & Transport",
    note: "Harga taping",
  },
  {
    occurredOn: "2026-11-10",
    amount: 195_000,
    category: "Perlengkapan & Seragam",
    note: "Ban kapten",
  },
  {
    occurredOn: "2026-11-10",
    amount: 50_000,
    category: "Operasional, Medis & Transport",
    note: "Harga bensin (belanja)",
  },
  {
    occurredOn: "2026-11-10",
    amount: 50_000,
    category: "Konsumsi & Logistik",
    note: "Harga rokok (laki-laki)",
  },

  // Pengeluaran 2 (Minggu, 15/11/2026) — Subtotal: Rp 300.000
  {
    occurredOn: "2026-11-15",
    amount: 30_000,
    category: "Konsumsi & Logistik",
    note: "1 karton Aqua untuk minum teh",
  },
  {
    occurredOn: "2026-11-15",
    amount: 70_000,
    category: "Konsumsi & Logistik",
    note: "Rokok",
  },
  {
    occurredOn: "2026-11-15",
    amount: 100_000,
    category: "Administrasi & Regulasi",
    note: "Uang kartu",
  },
  {
    occurredOn: "2026-11-15",
    amount: 100_000,
    category: "Honorarium Pemain",
    note: "Uang pemain luar",
  },

  // Pengeluaran 3 (20/11/2026) — Subtotal: Rp 410.000
  {
    occurredOn: "2026-11-20",
    amount: 60_000,
    category: "Konsumsi & Logistik",
    note: "2 karton Aqua habis bermain",
  },
  {
    occurredOn: "2026-11-20",
    amount: 50_000,
    category: "Konsumsi & Logistik",
    note: "1 bungkus rokok",
  },
  {
    occurredOn: "2026-11-20",
    amount: 100_000,
    category: "Honorarium Pemain",
    note: "Pemain luar",
  },
  {
    occurredOn: "2026-11-20",
    amount: 100_000,
    category: "Administrasi & Regulasi",
    note: "Uang kartu",
  },
  {
    occurredOn: "2026-11-20",
    amount: 100_000,
    category: "Konsumsi & Logistik",
    note: "Uang minum laki-laki",
  },

  // Pengeluaran 3 Sabtu (21/11/2026) — Subtotal: Rp 95.000
  {
    occurredOn: "2026-11-21",
    amount: 15_000,
    category: "Konsumsi & Logistik",
    note: "Harga rokok",
  },
  {
    occurredOn: "2026-11-21",
    amount: 20_000,
    category: "Operasional, Medis & Transport",
    note: "Harga minyak (Adita bantu ambil laki-laki)",
  },
  {
    occurredOn: "2026-11-21",
    amount: 50_000,
    category: "Perlengkapan & Seragam",
    note: "Harga baju Dinasti",
  },
  {
    occurredOn: "2026-11-21",
    amount: 10_000,
    category: "Konsumsi & Logistik",
    note: "Harga rokok laki-laki",
  },

  // Pengeluaran 4 Jumat (27/11/2026) — Subtotal: Rp 400.000
  {
    occurredOn: "2026-11-27",
    amount: 100_000,
    category: "Administrasi & Regulasi",
    note: "Harga jaminan",
  },
  {
    occurredOn: "2026-11-27",
    amount: 200_000,
    category: "Honorarium Pemain",
    note: "Bayar pemain luar",
  },
  {
    occurredOn: "2026-11-27",
    amount: 50_000,
    category: "Konsumsi & Logistik",
    note: "Harga rokok laki-laki",
  },
  {
    occurredOn: "2026-11-27",
    amount: 50_000,
    category: "Perlengkapan & Seragam",
    note: "Harga kaos kaki 2 orang (Jhon dan Agus)",
  },

  // Pengeluaran ke-5 Sabtu (28/11/2026) — Subtotal: Rp 20.000
  {
    occurredOn: "2026-11-28",
    amount: 20_000,
    category: "Konsumsi & Logistik",
    note: "Harga mangga laki-laki",
  },
];

export const INITIAL_TREASURER_EXPENSE_TOTAL = INITIAL_TREASURER_EXPENSES.reduce(
  (sum, item) => sum + item.amount,
  0,
);
