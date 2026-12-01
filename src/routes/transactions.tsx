import { createFileRoute } from "@tanstack/react-router";
import { TransactionsPage } from "@/components/finance-pages";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "Finance Patapari | Transaksi" },
      {
        name: "description",
        content: "Cari, filter, dan telusuri riwayat transaksi Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:title", content: "Finance Patapari | Transaksi" },
      {
        property: "og:description",
        content: "Cari, filter, dan telusuri riwayat transaksi Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TransactionsPage,
});
