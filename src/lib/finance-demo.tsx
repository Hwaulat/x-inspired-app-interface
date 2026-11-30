import { createContext, useContext, useState, type ReactNode } from "react";

export type TransactionType = "income" | "expense" | "transfer";

export interface DemoTransaction {
  id: string;
  type: TransactionType;
  account: string;
  destination?: string;
  category: string;
  amount: number;
  note: string;
  date: string;
}

export interface DemoAccount {
  name: string;
  type: "bank" | "cash" | "ewallet" | "credit_card";
  balance: number;
  subtitle: string;
}

export const demoAccounts: DemoAccount[] = [
  { name: "BCA", type: "bank", balance: 15_650_000, subtitle: "Rekening utama · 1234" },
  { name: "Tunai", type: "cash", balance: 1_250_000, subtitle: "Dompet harian" },
  { name: "GoPay", type: "ewallet", balance: 2_850_000, subtitle: "Dompet digital" },
  { name: "Mandiri", type: "bank", balance: 5_100_000, subtitle: "Tabungan · 8901" },
];

export const initialTransactions: DemoTransaction[] = [
  { id: "tx-01", type: "expense", account: "BCA", category: "Makanan & Minuman", amount: 48_000, note: "Makan siang", date: "2026-11-30" },
  { id: "tx-02", type: "income", account: "BCA", category: "Gaji", amount: 8_500_000, note: "Gaji bulanan", date: "2026-11-30" },
  { id: "tx-03", type: "expense", account: "GoPay", category: "Transportasi", amount: 24_000, note: "Perjalanan pulang", date: "2026-11-29" },
  { id: "tx-04", type: "expense", account: "BCA", category: "Belanja", amount: 325_000, note: "Belanja kebutuhan rumah", date: "2026-11-29" },
  { id: "tx-05", type: "transfer", account: "BCA", destination: "GoPay", category: "Transfer", amount: 500_000, note: "Isi saldo GoPay", date: "2026-11-28" },
  { id: "tx-06", type: "expense", account: "Tunai", category: "Makanan & Minuman", amount: 32_000, note: "Kopi sore", date: "2026-11-28" },
  { id: "tx-07", type: "expense", account: "BCA", category: "Tagihan", amount: 425_000, note: "Internet rumah", date: "2026-11-27" },
  { id: "tx-08", type: "income", account: "Mandiri", category: "Freelance", amount: 1_750_000, note: "Proyek desain", date: "2026-11-26" },
  { id: "tx-09", type: "expense", account: "GoPay", category: "Hiburan", amount: 85_000, note: "Tiket bioskop", date: "2026-11-25" },
  { id: "tx-10", type: "expense", account: "BCA", category: "Kesehatan", amount: 120_000, note: "Vitamin dan obat", date: "2026-11-24" },
];

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

interface FinanceDemoContextValue {
  transactions: DemoTransaction[];
  addTransaction: (transaction: Omit<DemoTransaction, "id">) => void;
}

const FinanceDemoContext = createContext<FinanceDemoContextValue | null>(null);

export function FinanceDemoProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState(initialTransactions);

  const addTransaction = (transaction: Omit<DemoTransaction, "id">) => {
    setTransactions((current) => [
      { ...transaction, id: `tx-${Date.now()}` },
      ...current,
    ]);
  };

  return (
    <FinanceDemoContext.Provider value={{ transactions, addTransaction }}>
      {children}
    </FinanceDemoContext.Provider>
  );
}

export function useFinanceDemo() {
  const context = useContext(FinanceDemoContext);
  if (!context) {
    throw new Error("FinanceDemoProvider is required to use demo finance data.");
  }
  return context;
}