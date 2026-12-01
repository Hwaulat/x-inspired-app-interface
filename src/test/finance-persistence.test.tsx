import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Database } from "@/lib/database.types";
import {
  formatYearMonthLabel,
  getLocalTodayIso,
  getLocalYearMonth,
  getPreviousYearMonth,
  getRecentMonthKeys,
  getRecentYearMonthOptions,
} from "@/lib/date";
import { FinanceDemoProvider, useFinanceDemo } from "@/lib/finance-demo";
import {
  INITIAL_TREASURER_EXPENSE_TOTAL,
  INITIAL_TREASURER_EXPENSES,
} from "@/lib/initial-treasurer-expenses";
import type { SessionUser } from "@/lib/supabase";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type AccountRow = Database["public"]["Tables"]["accounts"]["Row"];
type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];
type BudgetRow = Database["public"]["Tables"]["budgets"]["Row"];

function makeAwaitable<T extends Record<string, unknown>>(
  promise: Promise<{ data: unknown; error: null }>,
  extra: T,
) {
  return Object.assign(promise, extra);
}

function createMockDbState() {
  const defaultUser: SessionUser = {
    userId: "treasurer-user-1",
    email: "bendahara@patapari2019.id",
  };
  let activeSession: SessionUser | null = null;
  const authListeners = new Set<(user: SessionUser | null) => void>();

  let nextAccountId = 1;
  let nextTxId = 1;
  let nextBudgetId = 1;

  const accounts: AccountRow[] = [];
  const transactions: TransactionRow[] = [];
  const budgets: BudgetRow[] = [];

  const applyBalanceTrigger = (row: TransactionRow) => {
    const source = accounts.find((a) => a.id === row.account_id);
    if (!source) return;
    if (row.type === "income") {
      source.current_balance += row.amount;
    } else if (row.type === "expense") {
      source.current_balance -= row.amount;
    } else if (row.type === "transfer" && row.destination_account_id !== null) {
      const dest = accounts.find((a) => a.id === row.destination_account_id);
      source.current_balance -= row.amount;
      if (dest) dest.current_balance += row.amount;
    }
  };

  const notifyAuth = () => {
    for (const listener of authListeners) {
      listener(activeSession);
    }
  };

  const client = {
    rpc: vi.fn(),
    from: vi.fn((table: string) => {
      if (table === "accounts") {
        return {
          select: () =>
            makeAwaitable(Promise.resolve({ data: [...accounts], error: null }), {
              order: async () => ({ data: [...accounts], error: null }),
              eq: (_col: string, idVal: number) => ({
                single: async () => ({
                  data: accounts.find((item) => item.id === idVal) ?? null,
                  error: null,
                }),
              }),
            }),
          insert: (payload: Database["public"]["Tables"]["accounts"]["Insert"]) => {
            const now = new Date().toISOString();
            const inserted: AccountRow = {
              id: nextAccountId++,
              user_id: payload.user_id ?? defaultUser.userId,
              name: payload.name,
              type: payload.type,
              subtitle: payload.subtitle ?? "",
              initial_balance: payload.initial_balance ?? 0,
              current_balance: payload.current_balance ?? payload.initial_balance ?? 0,
              created_at: now,
              updated_at: now,
            };
            accounts.push(inserted);
            return makeAwaitable(Promise.resolve({ data: null, error: null }), {
              select: () => ({
                single: async () => ({ data: inserted, error: null }),
              }),
            });
          },
          update: (payload: Database["public"]["Tables"]["accounts"]["Update"]) => ({
            eq: async (_col: string, idVal: number) => {
              const target = accounts.find((item) => item.id === idVal);
              if (target) {
                if (payload.name !== undefined) target.name = payload.name;
                if (payload.type !== undefined) target.type = payload.type;
                if (payload.subtitle !== undefined) target.subtitle = payload.subtitle;
              }
              return { data: null, error: null };
            },
          }),
        };
      }

      if (table === "transactions") {
        const sortedTransactions = () =>
          [...transactions].sort((a, b) =>
            a.occurred_on === b.occurred_on
              ? b.id - a.id
              : b.occurred_on.localeCompare(a.occurred_on),
          );

        return {
          select: () =>
            makeAwaitable(Promise.resolve({ data: sortedTransactions(), error: null }), {
              order: () => ({
                order: async () => ({
                  data: sortedTransactions(),
                  error: null,
                }),
              }),
            }),
          insert: async (
            payload:
              | Database["public"]["Tables"]["transactions"]["Insert"]
              | Database["public"]["Tables"]["transactions"]["Insert"][],
          ) => {
            const items = Array.isArray(payload) ? payload : [payload];
            for (const item of items) {
              const row: TransactionRow = {
                id: nextTxId++,
                user_id: item.user_id ?? defaultUser.userId,
                type: item.type,
                account_id: item.account_id,
                destination_account_id: item.destination_account_id ?? null,
                category: item.category,
                amount: item.amount,
                note: item.note,
                occurred_on: item.occurred_on ?? getLocalTodayIso(),
                receipt_name: item.receipt_name ?? null,
                created_at: new Date().toISOString(),
              };
              transactions.push(row);
              applyBalanceTrigger(row);
            }
            return { data: null, error: null };
          },
        };
      }

      if (table === "budgets") {
        return {
          select: () => ({
            order: async () => ({ data: [...budgets], error: null }),
          }),
          insert: async (payload: Database["public"]["Tables"]["budgets"]["Insert"]) => {
            budgets.push({
              id: nextBudgetId++,
              user_id: payload.user_id ?? defaultUser.userId,
              name: payload.name,
              subtitle: payload.subtitle ?? "",
              limit_amount: payload.limit_amount,
              icon: payload.icon ?? "food",
              color: payload.color ?? "bg-chart-1",
              created_at: new Date().toISOString(),
            });
            return { data: null, error: null };
          },
          update: (payload: Database["public"]["Tables"]["budgets"]["Update"]) => ({
            eq: async (_col: string, idVal: number) => {
              const target = budgets.find((item) => item.id === idVal);
              if (target) {
                if (payload.limit_amount !== undefined) target.limit_amount = payload.limit_amount;
                if (payload.subtitle !== undefined) target.subtitle = payload.subtitle;
                if (payload.icon !== undefined) target.icon = payload.icon;
                if (payload.color !== undefined) target.color = payload.color;
              }
              return { data: null, error: null };
            },
          }),
        };
      }

      throw new Error(`Unexpected table ${table}`);
    }),
  };

  return {
    client,
    seedWorkspaceSnapshot: (ownerId: string, timestamp: string) => {
      const accountId = nextAccountId++;
      accounts.push({
        id: accountId,
        user_id: ownerId,
        name: "Kas Bendahara",
        type: "cash",
        subtitle: "Kas tunai",
        initial_balance: 0,
        current_balance: -INITIAL_TREASURER_EXPENSE_TOTAL,
        created_at: timestamp,
        updated_at: timestamp,
      });
      for (const item of INITIAL_TREASURER_EXPENSES) {
        transactions.push({
          id: nextTxId++,
          user_id: ownerId,
          type: "expense",
          account_id: accountId,
          destination_account_id: null,
          category: item.category,
          amount: item.amount,
          note: item.note,
          occurred_on: item.occurredOn,
          receipt_name: null,
          created_at: timestamp,
        });
      }
    },
    getActiveSession: () => activeSession,
    setActiveSession: (user: SessionUser | null) => {
      activeSession = user;
      notifyAuth();
    },
    subscribe: (listener: (user: SessionUser | null) => void) => {
      authListeners.add(listener);
      return () => {
        authListeners.delete(listener);
      };
    },
    defaultUser,
  };
}

let mockDb = createMockDbState();

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  TREASURER_USERNAME_DOMAIN: "patapari.id",
  normalizeTreasurerUsernameToEmail: (username: string) =>
    username.includes("@")
      ? username.trim().toLowerCase()
      : `${username.trim().toLowerCase()}@patapari.id`,
  extractDisplayUsername: (email?: string | null) => (email ?? "").replace(/@patapari\.id$/i, ""),
  getSupabaseClient: () => mockDb.client,
  getActiveSessionUser: vi.fn(async () => mockDb.getActiveSession()),
  requireAuthenticatedSession: vi.fn(async () => {
    const user = mockDb.getActiveSession();
    if (!user) {
      throw new Error("Sesi bendahara belum aktif.");
    }
    return user;
  }),
  signInWithTreasurerUsername: vi.fn(async (username: string) => {
    const clean = username.trim().toLowerCase();
    const user: SessionUser = {
      userId: mockDb.defaultUser.userId,
      email: clean.includes("@") ? clean : `${clean}@patapari.id`,
    };
    mockDb.setActiveSession(user);
    return user;
  }),
  signOutTreasurer: vi.fn(async () => {
    mockDb.setActiveSession(null);
  }),
  subscribeAuthStateChange: (cb: (user: SessionUser | null) => void) => mockDb.subscribe(cb),
}));

function TestHarness() {
  const {
    authRole,
    isTreasurer,
    displayIdentity,
    sessionUser,
    isAuthLoading,
    accounts,
    transactions,
    budgets,
    totalBalance,
    totalIncome,
    totalExpense,
    totalIncomeCount,
    totalExpenseCount,
    missingInitialExpenseCount,
    getCashflowTrend,
    isLoading,
    enterAsMember,
    signInTreasurer,
    signOut,
    addTransaction,
    addAccount,
    updateAccount,
    reconcileAccount,
    addBudget,
    updateBudget,
    importInitialTreasurerExpenses,
  } = useFinanceDemo();

  if (isAuthLoading || isLoading) {
    return <div data-testid="loading">loading</div>;
  }

  return (
    <div>
      <div data-testid="auth-role">{authRole ?? "none"}</div>
      <div data-testid="is-treasurer">{String(isTreasurer)}</div>
      <div data-testid="display-identity">{displayIdentity ?? "signed-out"}</div>
      <div data-testid="session-email">{sessionUser?.email ?? "signed-out"}</div>
      <div data-testid="total-balance">{totalBalance}</div>
      <div data-testid="total-income">{totalIncome}</div>
      <div data-testid="total-expense">{totalExpense}</div>
      <div data-testid="total-income-count">{totalIncomeCount}</div>
      <div data-testid="total-expense-count">{totalExpenseCount}</div>
      <div data-testid="missing-initial-count">{missingInitialExpenseCount}</div>
      <div data-testid="tx-count">{transactions.length}</div>
      <div data-testid="account-count">{accounts.length}</div>
      <div data-testid="account-names">{accounts.map((a) => a.name).join(",")}</div>
      <div data-testid="budget-count">{budgets.length}</div>
      <div data-testid="budget-spent">{budgets[0]?.spent ?? 0}</div>
      <div data-testid="budget-limit">{budgets[0]?.limit ?? 0}</div>
      <div data-testid="trend-12-len">{getCashflowTrend(12).length}</div>
      <div data-testid="notes">{transactions.map((t) => t.note).join(",")}</div>
      <button type="button" data-testid="enter-member-btn" onClick={() => enterAsMember()}>
        enter-member
      </button>
      <button
        type="button"
        data-testid="sign-in-btn"
        onClick={() => void signInTreasurer("bendahara", "patapari2019")}
      >
        sign-in
      </button>
      <button type="button" data-testid="sign-out-btn" onClick={() => void signOut()}>
        sign-out
      </button>
      <button
        type="button"
        data-testid="import-initial-btn"
        onClick={() => void importInitialTreasurerExpenses()}
      >
        import-initial
      </button>
      <button
        type="button"
        data-testid="add-account-btn"
        onClick={() =>
          void addAccount({
            name: "BCA",
            type: "bank",
            initialBalance: 1_000_000,
            subtitle: "Rekening utama",
          })
        }
      >
        add-account
      </button>
      <button
        type="button"
        data-testid="add-income-btn"
        onClick={() =>
          void addTransaction({
            type: "income",
            accountId: accounts[0]!.id,
            category: "Iuran Tim",
            amount: 2_500_000,
            note: "Iuran tim bulan lalu",
            date: "2026-10-15",
          })
        }
      >
        add-income
      </button>
      <button
        type="button"
        data-testid="add-expense-btn"
        onClick={() =>
          void addTransaction({
            type: "expense",
            accountId: accounts[0]!.id,
            category: "Konsumsi & Logistik",
            amount: 50_000,
            note: "Air mineral dan teh",
            date: getLocalTodayIso(),
          })
        }
      >
        add-expense
      </button>
      <button
        type="button"
        data-testid="update-account-btn"
        onClick={() =>
          void updateAccount({
            id: accounts[0]!.id,
            name: "BCA Utama",
            type: "bank",
            subtitle: "Rekening payroll",
          })
        }
      >
        update-account
      </button>
      <button
        type="button"
        data-testid="reconcile-btn"
        onClick={() =>
          void reconcileAccount({
            accountId: accounts[0]!.id,
            actualBalance: 3_600_000,
            note: "Rekonsiliasi saldo",
          })
        }
      >
        reconcile
      </button>
      <button
        type="button"
        data-testid="add-budget-btn"
        onClick={() =>
          void addBudget({
            name: "Konsumsi & Logistik",
            subtitle: "Makanan berat, air mineral/galon/teh, rokok tim/official, buah",
            limitAmount: 1_000_000,
            icon: "food",
            color: "bg-chart-1",
          })
        }
      >
        add-budget
      </button>
      <button
        type="button"
        data-testid="update-budget-btn"
        onClick={() =>
          void updateBudget({
            id: budgets[0]!.id,
            limitAmount: 1_500_000,
            subtitle: "Makanan berat dan logistik tanding",
            icon: "food",
            color: "bg-chart-1",
          })
        }
      >
        update-budget
      </button>
    </div>
  );
}

const textOf = (rootEl: HTMLElement, testId: string) =>
  rootEl.querySelector(`[data-testid="${testId}"]`)?.textContent ?? "";

describe("Date helpers", () => {
  it("computes local date keys and month options consistently", () => {
    const sample = new Date(2026, 10, 30, 22, 15, 0);
    expect(getLocalTodayIso(sample)).toBe("2026-11-30");
    expect(getLocalYearMonth(sample)).toBe("2026-11");
    expect(getPreviousYearMonth("2026-01")).toBe("2025-12");
    expect(getRecentMonthKeys(6, sample).map((m) => m.key)).toEqual([
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
    ]);
    expect(formatYearMonthLabel("2026-11")).toContain("2026");
    expect(getRecentYearMonthOptions(3, sample).map((m) => m.key)).toEqual([
      "2026-11",
      "2026-10",
      "2026-09",
    ]);
  });
});

describe("Initial treasurer expense dataset", () => {
  it("contains all 28 expense entries totaling Rp 6.380.000", () => {
    expect(INITIAL_TREASURER_EXPENSES).toHaveLength(28);
    expect(INITIAL_TREASURER_EXPENSE_TOTAL).toBe(6_380_000);
  });
});

describe("Treasurer auth and Supabase persistence", () => {
  beforeEach(() => {
    window.localStorage.removeItem("fp_member_guest_session");
    mockDb = createMockDbState();
  });

  it("supports User Biasa instant member entry and username-based treasurer login with persistence", async () => {
    const container1 = document.createElement("div");
    document.body.appendChild(container1);
    const root1 = createRoot(container1);

    const queryClient1 = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    await act(async () => {
      root1.render(
        <QueryClientProvider client={queryClient1}>
          <FinanceDemoProvider>
            <TestHarness />
          </FinanceDemoProvider>
        </QueryClientProvider>,
      );
    });

    // Requires choosing login option before querying Supabase tables
    await vi.waitFor(() => {
      expect(textOf(container1, "auth-role")).toBe("none");
      expect(textOf(container1, "session-email")).toBe("signed-out");
    });
    expect(mockDb.client.from).not.toHaveBeenCalled();

    // User Biasa logs in directly without username/password
    await act(async () => {
      (container1.querySelector('[data-testid="enter-member-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container1, "auth-role")).toBe("member");
      expect(textOf(container1, "is-treasurer")).toBe("false");
      expect(textOf(container1, "display-identity")).toBe("User Biasa");
      expect(textOf(container1, "trend-12-len")).toBe("12");
    });

    // Sign out back to gate, then sign in as Bendahara using username + password
    await act(async () => {
      (container1.querySelector('[data-testid="sign-out-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container1, "auth-role")).toBe("none");
    });

    await act(async () => {
      (container1.querySelector('[data-testid="sign-in-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container1, "auth-role")).toBe("treasurer");
      expect(textOf(container1, "is-treasurer")).toBe("true");
      expect(textOf(container1, "display-identity")).toBe("bendahara");
      expect(textOf(container1, "session-email")).toBe("bendahara@patapari.id");
      expect(textOf(container1, "trend-12-len")).toBe("12");
    });

    // Starts completely empty (no dummy data)
    expect(textOf(container1, "total-balance")).toBe("0");
    expect(textOf(container1, "account-count")).toBe("0");
    expect(textOf(container1, "tx-count")).toBe("0");
    expect(textOf(container1, "budget-count")).toBe("0");
    expect(mockDb.client.rpc).not.toHaveBeenCalled();

    // User creates their real account and budget
    await act(async () => {
      (container1.querySelector('[data-testid="add-account-btn"]') as HTMLButtonElement).click();
      (container1.querySelector('[data-testid="add-budget-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container1, "account-count")).toBe("1");
      expect(textOf(container1, "budget-count")).toBe("1");
      expect(textOf(container1, "total-balance")).toBe("1000000");
    });

    // User adds real income + expense, updates account & budget
    await act(async () => {
      (container1.querySelector('[data-testid="add-income-btn"]') as HTMLButtonElement).click();
      (container1.querySelector('[data-testid="add-expense-btn"]') as HTMLButtonElement).click();
      (container1.querySelector('[data-testid="update-account-btn"]') as HTMLButtonElement).click();
      (container1.querySelector('[data-testid="update-budget-btn"]') as HTMLButtonElement).click();
    });

    // 1,000,000 + 2,500,000 - 50,000 = 3,450,000
    await vi.waitFor(() => {
      expect(textOf(container1, "total-balance")).toBe("3450000");
      expect(textOf(container1, "total-income")).toBe("2500000");
      expect(textOf(container1, "total-expense")).toBe("50000");
      expect(textOf(container1, "total-income-count")).toBe("1");
      expect(textOf(container1, "total-expense-count")).toBe("1");
      expect(textOf(container1, "tx-count")).toBe("2");
      expect(textOf(container1, "budget-spent")).toBe("50000");
      expect(textOf(container1, "budget-limit")).toBe("1500000");
      expect(textOf(container1, "account-names")).toBe("BCA Utama");
    });

    // Reconcile balance from 3,450,000 to 3,600,000
    await act(async () => {
      (container1.querySelector('[data-testid="reconcile-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container1, "total-balance")).toBe("3600000");
      expect(textOf(container1, "total-income")).toBe("2650000");
      expect(textOf(container1, "total-income-count")).toBe("2");
      expect(textOf(container1, "tx-count")).toBe("3");
    });

    await act(async () => {
      root1.unmount();
    });
    container1.remove();

    // Simulate next treasurer logging in on another device
    const container2 = document.createElement("div");
    document.body.appendChild(container2);
    const root2 = createRoot(container2);

    const queryClient2 = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    await act(async () => {
      root2.render(
        <QueryClientProvider client={queryClient2}>
          <FinanceDemoProvider>
            <TestHarness />
          </FinanceDemoProvider>
        </QueryClientProvider>,
      );
    });

    await vi.waitFor(() => {
      expect(textOf(container2, "total-balance")).toBe("3600000");
    });

    expect(textOf(container2, "tx-count")).toBe("3");
    expect(textOf(container2, "total-income")).toBe("2650000");
    expect(textOf(container2, "total-expense")).toBe("50000");
    expect(textOf(container2, "account-names")).toBe("BCA Utama");
    expect(textOf(container2, "notes")).toContain("Iuran tim bulan lalu");
    expect(textOf(container2, "notes")).toContain("Air mineral dan teh");
    expect(mockDb.client.rpc).not.toHaveBeenCalled();

    await act(async () => {
      root2.unmount();
    });
    container2.remove();
  });

  it("imports all 28 initial expenses (Rp 6.380.000) into Kas Bendahara idempotently", async () => {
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
            <TestHarness />
          </FinanceDemoProvider>
        </QueryClientProvider>,
      );
    });

    await vi.waitFor(() => {
      expect(textOf(container, "session-email")).toBe("signed-out");
    });

    await act(async () => {
      (container.querySelector('[data-testid="sign-in-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container, "missing-initial-count")).toBe("28");
    });

    // Trigger initial import
    await act(async () => {
      (container.querySelector('[data-testid="import-initial-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container, "tx-count")).toBe("28");
      expect(textOf(container, "total-expense")).toBe("6380000");
      expect(textOf(container, "total-balance")).toBe("-6380000");
      expect(textOf(container, "account-names")).toBe("Kas Bendahara");
      expect(textOf(container, "missing-initial-count")).toBe("0");
    });

    // Trigger again — must not duplicate any items
    await act(async () => {
      (container.querySelector('[data-testid="import-initial-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container, "tx-count")).toBe("28");
      expect(textOf(container, "total-expense")).toBe("6380000");
      expect(textOf(container, "account-count")).toBe("1");
    });

    // Sign out clears session, signing back in restores all 28 items
    await act(async () => {
      (container.querySelector('[data-testid="sign-out-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container, "session-email")).toBe("signed-out");
    });

    await act(async () => {
      (container.querySelector('[data-testid="sign-in-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container, "tx-count")).toBe("28");
      expect(textOf(container, "total-expense")).toBe("6380000");
      expect(textOf(container, "notes")).toContain("Uang baju bola");
      expect(textOf(container, "notes")).toContain("Harga mangga laki-laki");
    });

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("does not double User Biasa totals when legacy user records coexist in Supabase", async () => {
    mockDb.seedWorkspaceSnapshot("legacy-user-old", "2026-12-01T00:41:06.000Z");
    mockDb.seedWorkspaceSnapshot("treasurer-user-current", "2026-12-01T01:42:44.000Z");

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
            <TestHarness />
          </FinanceDemoProvider>
        </QueryClientProvider>,
      );
    });

    await vi.waitFor(() => {
      expect(textOf(container, "auth-role")).toBe("none");
    });

    await act(async () => {
      (container.querySelector('[data-testid="enter-member-btn"]') as HTMLButtonElement).click();
    });

    await vi.waitFor(() => {
      expect(textOf(container, "auth-role")).toBe("member");
      expect(textOf(container, "total-expense")).toBe("6380000");
    });

    expect(textOf(container, "total-balance")).toBe("-6380000");
    expect(textOf(container, "tx-count")).toBe("28");
    expect(textOf(container, "account-count")).toBe("1");

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
