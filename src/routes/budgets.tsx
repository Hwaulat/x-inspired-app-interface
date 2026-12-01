import { createFileRoute } from "@tanstack/react-router";
import { BudgetsPage } from "@/components/finance-pages";

export const Route = createFileRoute("/budgets")({
  head: () => ({
    meta: [
      { title: "Finance Patapari | Anggaran" },
      {
        name: "description",
        content: "Lihat anggaran dan pemakaian setiap kategori Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:title", content: "Finance Patapari | Anggaran" },
      {
        property: "og:description",
        content: "Lihat anggaran dan pemakaian setiap kategori Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BudgetsPage,
});
