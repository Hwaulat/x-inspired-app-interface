import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/finance-pages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Finance Patapari | Ringkasan keuangan" },
      {
        name: "description",
        content: "Pantau saldo, arus kas, dan transaksi terbaru Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:title", content: "Finance Patapari | Ringkasan keuangan" },
      {
        property: "og:description",
        content: "Pantau saldo, arus kas, dan transaksi terbaru Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});
