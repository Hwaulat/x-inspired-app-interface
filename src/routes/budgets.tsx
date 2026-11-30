import { createFileRoute } from "@tanstack/react-router";
import { BudgetsPage } from "@/components/finance-pages";

export const Route = createFileRoute("/budgets")({
  head: () => ({
    meta: [
      { title: "Finance Patapari | Anggaran" },
      { name: "description", content: "Lihat anggaran bulanan dan pemakaian setiap kategori di Finance Patapari." },
      { property: "og:title", content: "Finance Patapari | Anggaran" },
      { property: "og:description", content: "Lihat anggaran bulanan dan pemakaian setiap kategori di Finance Patapari." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BudgetsPage,
});