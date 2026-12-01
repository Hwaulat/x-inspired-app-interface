import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/finance-pages";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Finance Patapari | Pengaturan" },
      {
        name: "description",
        content: "Kelola akun, dompet, dan preferensi Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:title", content: "Finance Patapari | Pengaturan" },
      {
        property: "og:description",
        content: "Kelola akun, dompet, dan preferensi Keuangan Alumni PATAPARI 2019.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});
