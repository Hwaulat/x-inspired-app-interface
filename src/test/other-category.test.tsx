import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FinanceShell } from "@/components/finance-shell";
import { OTHER_CATEGORY_NAME, TRANSACTION_CATEGORIES } from "@/lib/categories";
import { FinanceDemoProvider } from "@/lib/finance-demo";
import type { SessionUser } from "@/lib/supabase";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const insertedTransactions: Array<{ type: string; category: string; amount: number }> = [];

const sessionUser: SessionUser = {
  userId: "treasurer-1",
  email: "bendahara@patapari2019.id",
};

const mockClient = {
  from: vi.fn((table: string) => {
    if (table === "accounts") {
      return {
        select: () => ({
          order: async () => ({
            data: [
              {
                id: 1,
                user_id: sessionUser.userId,
                name: "Kas Bendahara",
                type: "cash",
                subtitle: "Kas tunai",
                initial_balance: 1_000_000,
                current_balance: 1_000_000,
                created_at: "2026-11-01T00:00:00.000Z",
                updated_at: "2026-11-01T00:00:00.000Z",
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
              data: [],
              error: null,
            }),
          }),
        }),
        insert: async (payload: { type: string; category: string; amount: number }) => {
          insertedTransactions.push(payload);
          return { data: null, error: null };
        },
      };
    }

    if (table === "budgets") {
      return {
        select: () => ({
          order: async () => ({ data: [], error: null }),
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
  getActiveSessionUser: vi.fn(async () => sessionUser),
  requireAuthenticatedSession: vi.fn(async () => sessionUser),
  signInWithTreasurerUsername: vi.fn(async () => sessionUser),
  signOutTreasurer: vi.fn(async () => { }),
  subscribeAuthStateChange: () => () => { },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...rest }: { children: ReactNode; to: string }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

function setInputValue(input: HTMLInputElement, value: string) {
  const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  nativeSetter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("Lainnya custom category selection", () => {
  beforeEach(() => {
    insertedTransactions.length = 0;
  });

  it("includes Lainnya in expense and income categories", () => {
    expect(TRANSACTION_CATEGORIES.expense.at(-1)).toBe(OTHER_CATEGORY_NAME);
    expect(TRANSACTION_CATEGORIES.income.at(-1)).toBe(OTHER_CATEGORY_NAME);
  });

  it("reveals manual category input when Lainnya is chosen and saves custom category", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <FinanceDemoProvider>
            <FinanceShell active="dashboard" title="Dashboard" description="Test">
              <div>Content</div>
            </FinanceShell>
          </FinanceDemoProvider>
        </QueryClientProvider>,
      );
    });

    await vi.waitFor(() => {
      const addButton = Array.from(container.querySelectorAll("button")).find((btn) =>
        btn.textContent?.includes("Transaksi baru"),
      );
      expect(addButton).toBeTruthy();
    });

    // Open TransactionComposer sheet
    await act(async () => {
      const addButton = Array.from(container.querySelectorAll("button")).find((btn) =>
        btn.textContent?.includes("Transaksi baru"),
      )!;
      addButton.click();
    });

    await vi.waitFor(() => {
      expect(document.querySelector("#transaction-amount")).toBeTruthy();
    });

    // Preset is initially active, so manual category input is hidden
    expect(document.querySelector("#transaction-custom-category")).toBeNull();

    // Choose "Lainnya"
    await act(async () => {
      const lainnyaBtn = Array.from(document.querySelectorAll("button")).find(
        (btn) => btn.textContent?.trim() === OTHER_CATEGORY_NAME,
      );
      expect(lainnyaBtn).toBeTruthy();
      lainnyaBtn!.click();
    });

    const customInput = document.querySelector("#transaction-custom-category") as HTMLInputElement;
    expect(customInput).toBeTruthy();

    await act(async () => {
      const amountInput = document.querySelector("#transaction-amount") as HTMLInputElement;
      setInputValue(amountInput, "250000");
      setInputValue(customInput, "Sewa Lapangan Malam");
    });

    await act(async () => {
      const form = customInput.closest("form")!;
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    await vi.waitFor(() => {
      expect(insertedTransactions).toHaveLength(1);
    });

    expect(insertedTransactions[0]).toMatchObject({
      type: "expense",
      amount: 250000,
      category: "Sewa Lapangan Malam",
    });

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
