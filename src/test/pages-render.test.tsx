import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  INITIAL_TREASURER_ACCOUNT,
  INITIAL_TREASURER_EXPENSES,
} from "@/lib/initial-treasurer-expenses";
import type { SessionUser } from "@/lib/supabase";
import { routeTree } from "@/routeTree.gen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
  };
}

let activeSession: SessionUser | null = null;
let useEmptyData = false;

const populatedTransactions = INITIAL_TREASURER_EXPENSES.map((item, idx) => ({
  id: idx + 1,
  user_id: "treasurer-1",
  type: "expense" as const,
  account_id: 1,
  destination_account_id: null,
  category: item.category,
  amount: item.amount,
  note: item.note,
  occurred_on: item.occurredOn,
  receipt_name: null,
  created_at: "2026-11-10T00:00:00.000Z",
}));

const mockClient = {
  from: vi.fn((table: string) => {
    if (table === "accounts") {
      return {
        select: () => ({
          order: async () => ({
            data: useEmptyData
              ? []
              : [
                {
                  id: 1,
                  user_id: "treasurer-1",
                  name: INITIAL_TREASURER_ACCOUNT.name,
                  type: INITIAL_TREASURER_ACCOUNT.type,
                  subtitle: INITIAL_TREASURER_ACCOUNT.subtitle,
                  initial_balance: 0,
                  current_balance: -6_380_000,
                  created_at: "2026-11-10T00:00:00.000Z",
                  updated_at: "2026-11-10T00:00:00.000Z",
                },
              ],
            error: null,
          }),
        }),
      };
    }
    if (table === "transactions") {
      return {
        select: () => ({
          order: () => ({
            order: async () => ({
              data: useEmptyData ? [] : populatedTransactions,
              error: null,
            }),
          }),
        }),
      };
    }
    if (table === "budgets") {
      return {
        select: () => ({
          order: async () => ({
            data: useEmptyData
              ? []
              : [
                {
                  id: 1,
                  user_id: "treasurer-1",
                  name: "Perlengkapan & Seragam",
                  subtitle: "Jersey & perlengkapan",
                  limit_amount: 5_000_000,
                  icon: "shopping",
                  color: "bg-chart-3",
                  created_at: "2026-11-10T00:00:00.000Z",
                },
              ],
            error: null,
          }),
        }),
      };
    }
    throw new Error(`Unexpected table ${table}`);
  }),
};

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  TREASURER_USERNAME_DOMAIN: "patapari.id",
  normalizeTreasurerUsernameToEmail: (username: string) =>
    username.includes("@") ? username.trim().toLowerCase() : `${username.trim().toLowerCase()}@patapari.id`,
  extractDisplayUsername: (email?: string | null) =>
    (email ?? "").replace(/@patapari\.id$/i, ""),
  getSupabaseClient: () => mockClient,
  getActiveSessionUser: vi.fn(async () => activeSession),
  requireAuthenticatedSession: vi.fn(async () => activeSession),
  signInWithTreasurerUsername: vi.fn(async () => activeSession),
  signOutTreasurer: vi.fn(async () => { }),
  subscribeAuthStateChange: () => () => { },
}));

async function renderRoute(path: string): Promise<{ text: string; cleanup: () => Promise<void> }> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });

  await router.load();

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
  });

  await act(async () => {
    await new Promise((r) => setTimeout(r, 120));
  });

  const text = container.textContent ?? "";
  return {
    text,
    cleanup: async () => {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    },
  };
}

describe("Role-based login gate and routes", () => {
  beforeEach(() => {
    window.localStorage.removeItem("fp_member_guest_session");
    activeSession = null;
    useEmptyData = false;
  });

  it("shows 2-option login screen with User Biasa button and Username+Password Bendahara form", async () => {
    const res = await renderRoute("/");
    expect(res.text).not.toContain("This page didn't load");
    expect(res.text).toContain("Masuk sebagai User Biasa");
    expect(res.text).toContain("Username bendahara");
    expect(res.text).toContain("Masuk sebagai Bendahara");
    expect(res.text).not.toContain("Daftar Akun");
    expect(res.text).not.toContain("Email bendahara");
    await res.cleanup();
  });

  it("restricts User Biasa to read-only Dashboard and Anggaran only", async () => {
    window.localStorage.setItem("fp_member_guest_session", "true");

    const dash = await renderRoute("/");
    expect(dash.text).toContain("Total saldo");
    expect(dash.text).toContain("Dashboard");
    expect(dash.text).toContain("Anggaran");
    expect(dash.text).not.toContain("Transaksi baru");
    expect(dash.text).not.toContain("Pengaturan");
    expect(dash.text).not.toContain("Impor 28 Pengeluaran");
    await dash.cleanup();

    const bdg = await renderRoute("/budgets");
    expect(bdg.text).toContain("Anggaran kategori");
    expect(bdg.text).not.toContain("Tambah anggaran");
    await bdg.cleanup();

    const restrictedTx = await renderRoute("/transactions");
    expect(restrictedTx.text).not.toContain("Cari catatan atau kategori");
    await restrictedTx.cleanup();

    const restrictedSettings = await renderRoute("/settings");
    expect(restrictedSettings.text).not.toContain("Tambah akun");
    await restrictedSettings.cleanup();
  });

  it("grants Bendahara full access across all 4 routes with empty or populated data", async () => {
    activeSession = { userId: "treasurer-1", email: "bendahara@patapari.id" };
    useEmptyData = true;

    const emptyDash = await renderRoute("/");
    expect(emptyDash.text).toContain("Impor 28 Pengeluaran");
    expect(emptyDash.text).toContain("Transaksi baru");
    await emptyDash.cleanup();

    useEmptyData = false;
    const dash = await renderRoute("/");
    expect(dash.text).toContain("Total saldo");
    expect(dash.text).toContain("bendahara");
    await dash.cleanup();

    const tx = await renderRoute("/transactions");
    expect(tx.text).toContain("Uang baju bola");
    await tx.cleanup();

    const bdg = await renderRoute("/budgets");
    expect(bdg.text).toContain("Tambah anggaran");
    await bdg.cleanup();

    const cfg = await renderRoute("/settings");
    expect(cfg.text).toContain("Kas Bendahara");
    expect(cfg.text).toContain("bendahara");
    await cfg.cleanup();
  });
});
