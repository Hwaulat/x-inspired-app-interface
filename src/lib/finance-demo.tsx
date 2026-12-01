import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Context,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { AccountType, Database, TransactionType } from "@/lib/database.types";
import { getLocalTodayIso, getLocalYearMonth, getRecentMonthKeys } from "@/lib/date";
import {
  INITIAL_TREASURER_ACCOUNT,
  INITIAL_TREASURER_EXPENSE_TOTAL,
  INITIAL_TREASURER_EXPENSES,
} from "@/lib/initial-treasurer-expenses";
import {
  extractDisplayUsername,
  getActiveSessionUser,
  getSupabaseClient,
  isSupabaseConfigured,
  requireAuthenticatedSession,
  signInWithTreasurerUsername,
  signOutTreasurer,
  subscribeAuthStateChange,
  type SessionUser,
} from "@/lib/supabase";

export type { AccountType, SessionUser, TransactionType };

export type AuthRole = "member" | "treasurer";

const MEMBER_SESSION_STORAGE_KEY = "fp_member_guest_session";

export interface DemoTransaction {
  id: string;
  type: TransactionType;
  accountId: number;
  account: string;
  destinationAccountId?: number;
  destination?: string;
  category: string;
  amount: number;
  note: string;
  date: string;
  receiptName?: string;
}

export interface DemoAccount {
  id: number;
  name: string;
  type: AccountType;
  balance: number;
  initialBalance: number;
  subtitle: string;
}

export interface FinanceBudget {
  id: number;
  name: string;
  subtitle: string;
  limit: number;
  spent: number;
  icon: string;
  color: string;
}

export interface CashflowPoint {
  month: string;
  income: number;
  expense: number;
}

export interface CreateTransactionInput {
  type: TransactionType;
  accountId: number;
  destinationAccountId?: number;
  category: string;
  amount: number;
  note: string;
  date: string;
  receiptName?: string;
}

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  initialBalance: number;
  subtitle: string;
}

export interface UpdateAccountInput {
  id: number;
  name: string;
  type: AccountType;
  subtitle: string;
}

export interface ReconcileAccountInput {
  accountId: number;
  actualBalance: number;
  note?: string;
}

export interface CreateBudgetInput {
  name: string;
  subtitle: string;
  limitAmount: number;
  icon: string;
  color: string;
}

export interface UpdateBudgetInput {
  id: number;
  limitAmount: number;
  subtitle: string;
  icon: string;
  color: string;
}

export interface TransactionComposerPrefill {
  type?: TransactionType;
  accountId?: number;
  destinationAccountId?: number;
  category?: string;
  amount?: number;
  note?: string;
}

export interface ImportInitialExpensesResult {
  insertedCount: number;
  accountCreated: boolean;
}

type AccountRow = Database["public"]["Tables"]["accounts"]["Row"];
type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];
type BudgetRow = Database["public"]["Tables"]["budgets"]["Row"];

interface WorkspaceData {
  userId: string | null;
  accounts: DemoAccount[];
  transactions: DemoTransaction[];
  budgets: Omit<FinanceBudget, "spent">[];
}

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export function formatSupabaseError(error: unknown): string {
  if (!error || typeof error !== "object") {
    return "Terjadi kesalahan saat menghubungkan ke Supabase.";
  }

  const record = error as { message?: unknown; code?: unknown };
  const message = typeof record.message === "string" ? record.message : "";
  const code = typeof record.code === "string" ? record.code : "";
  const combined = `${code} ${message}`.toLowerCase();

  if (combined.includes("invalid login credentials")) {
    return "Username atau kata sandi bendahara salah.";
  }

  if (combined.includes("email not confirmed")) {
    return "Akun bendahara belum terkonfirmasi di Supabase. Centang Auto Confirm User saat menambahkan akun di Authentication → Users.";
  }

  if (code === "23505") {
    return "Data dengan nama atau kategori tersebut sudah ada.";
  }

  if (code === "42501" || combined.includes("permission denied")) {
    return "Izin baca tabel di Supabase belum dibuka untuk role anon (42501). Jalankan GRANT SELECT dan policy SELECT TO anon di SQL Editor Supabase Dashboard, lalu klik Muat ulang.";
  }

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    code === "PGRST202" ||
    combined.includes("could not find the table") ||
    combined.includes("does not exist")
  ) {
    return "Skema database Finance Patapari belum dibuat di project Supabase ini. Jalankan skrip SQL setup di SQL Editor Supabase Dashboard lalu klik Muat ulang.";
  }

  if (message) {
    return message;
  }

  return "Gagal memuat data dari Supabase.";
}

function buildExpenseSignature(item: {
  occurredOn: string;
  amount: number;
  category: string;
  note: string;
}): string {
  return `${item.occurredOn}|expense|${item.amount}|${item.category}|${item.note.trim().toLowerCase()}`;
}

function mapAccountRow(row: AccountRow): DemoAccount {
  return {
    id: Number(row.id),
    name: row.name,
    type: row.type,
    balance: Number(row.current_balance),
    initialBalance: Number(row.initial_balance),
    subtitle: row.subtitle,
  };
}

function mapTransactionRow(
  row: TransactionRow,
  accountNamesById: Map<number, string>,
): DemoTransaction {
  const accountId = Number(row.account_id);
  const destinationAccountId =
    row.destination_account_id !== null ? Number(row.destination_account_id) : undefined;
  const accountName = accountNamesById.get(accountId) ?? `Akun #${accountId}`;
  const destinationName =
    destinationAccountId !== undefined
      ? (accountNamesById.get(destinationAccountId) ?? `Akun #${destinationAccountId}`)
      : undefined;

  return {
    id: String(row.id),
    type: row.type,
    accountId,
    account: accountName,
    ...(destinationAccountId !== undefined ? { destinationAccountId } : {}),
    ...(destinationName !== undefined ? { destination: destinationName } : {}),
    category: row.category,
    amount: Number(row.amount),
    note: row.note,
    date: row.occurred_on,
    ...(row.receipt_name ? { receiptName: row.receipt_name } : {}),
  };
}

function selectPrimaryOwnerId(
  accountRows: AccountRow[],
  transactionRows: TransactionRow[],
  budgetRows: BudgetRow[],
): string | null {
  let bestOwner: string | null = null;
  let bestTimestamp = -Infinity;

  const consider = (
    ownerId: string | null | undefined,
    timestampRaw: string | null | undefined,
  ) => {
    if (!ownerId) return;
    const ms = timestampRaw ? Date.parse(timestampRaw) : 0;
    const score = Number.isFinite(ms) ? ms : 0;
    if (bestOwner === null || score >= bestTimestamp) {
      bestOwner = ownerId;
      bestTimestamp = score;
    }
  };

  for (const row of accountRows) {
    consider(row.user_id, row.updated_at || row.created_at);
  }
  for (const row of transactionRows) {
    consider(row.user_id, row.created_at || row.occurred_on);
  }
  for (const row of budgetRows) {
    consider(row.user_id, row.created_at);
  }

  return bestOwner;
}

async function fetchWorkspaceData(role: AuthRole): Promise<WorkspaceData> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      "Konfigurasi Supabase belum tersedia. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di .env.local.",
    );
  }

  let userId: string | null = null;
  if (role === "treasurer") {
    const session = await requireAuthenticatedSession();
    userId = session.userId;
  }

  const [accountsRes, transactionsRes, budgetsRes] = await Promise.all([
    client.from("accounts").select("*").order("id", { ascending: true }),
    client
      .from("transactions")
      .select("*")
      .order("occurred_on", { ascending: false })
      .order("id", { ascending: false }),
    client.from("budgets").select("*").order("id", { ascending: true }),
  ]);

  if (accountsRes.error) throw accountsRes.error;
  if (transactionsRes.error) throw transactionsRes.error;
  if (budgetsRes.error) throw budgetsRes.error;

  const rawAccounts = accountsRes.data ?? [];
  const rawTransactions = transactionsRes.data ?? [];
  const rawBudgets = budgetsRes.data ?? [];

  const targetOwnerId =
    role === "treasurer" ? userId : selectPrimaryOwnerId(rawAccounts, rawTransactions, rawBudgets);

  const scopedAccounts = targetOwnerId
    ? rawAccounts.filter((row) => row.user_id === targetOwnerId)
    : rawAccounts;
  const scopedTransactions = targetOwnerId
    ? rawTransactions.filter((row) => row.user_id === targetOwnerId)
    : rawTransactions;
  const scopedBudgets = targetOwnerId
    ? rawBudgets.filter((row) => row.user_id === targetOwnerId)
    : rawBudgets;

  const accounts = scopedAccounts.map(mapAccountRow);
  const accountNamesById = new Map(accounts.map((account) => [account.id, account.name]));
  const transactions = scopedTransactions.map((row) => mapTransactionRow(row, accountNamesById));
  const budgets = scopedBudgets.map((row: BudgetRow) => ({
    id: Number(row.id),
    name: row.name,
    subtitle: row.subtitle,
    limit: Number(row.limit_amount),
    icon: row.icon,
    color: row.color,
  }));

  return { userId: userId ?? targetOwnerId, accounts, transactions, budgets };
}

interface FinanceDemoContextValue {
  authRole: AuthRole | null;
  isTreasurer: boolean;
  displayIdentity: string | null;
  sessionUser: SessionUser | null;
  sessionUserId: string | null;
  isAuthLoading: boolean;
  accounts: DemoAccount[];
  transactions: DemoTransaction[];
  budgets: FinanceBudget[];
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  totalIncomeCount: number;
  totalExpenseCount: number;
  cashflowTrend: CashflowPoint[];
  getCashflowTrend: (monthsCount: number) => CashflowPoint[];
  getBudgetsForMonth: (yearMonth: string) => FinanceBudget[];
  composerOpen: boolean;
  composerPrefill: TransactionComposerPrefill | null;
  openComposer: (prefill?: TransactionComposerPrefill) => void;
  closeComposer: () => void;
  isLoading: boolean;
  isFetching: boolean;
  isSavingTransaction: boolean;
  isSavingAccount: boolean;
  isSavingBudget: boolean;
  isImportingInitialData: boolean;
  missingInitialExpenseCount: number;
  errorMessage: string | null;
  enterAsMember: () => void;
  signInTreasurer: (username: string, password: string) => Promise<SessionUser>;
  signOut: () => Promise<void>;
  refetchWorkspace: () => Promise<void>;
  addTransaction: (transaction: CreateTransactionInput) => Promise<void>;
  addAccount: (account: CreateAccountInput) => Promise<void>;
  updateAccount: (account: UpdateAccountInput) => Promise<void>;
  reconcileAccount: (input: ReconcileAccountInput) => Promise<void>;
  addBudget: (budget: CreateBudgetInput) => Promise<void>;
  updateBudget: (budget: UpdateBudgetInput) => Promise<void>;
  importInitialTreasurerExpenses: () => Promise<ImportInitialExpensesResult>;
}

const CONTEXT_GLOBAL_KEY = "__PATAPARI_FINANCE_DEMO_CONTEXT__" as const;

type FinanceContextStore = typeof globalThis & {
  [CONTEXT_GLOBAL_KEY]?: Context<FinanceDemoContextValue | null>;
};

function getFinanceDemoContext() {
  const store = globalThis as FinanceContextStore;
  if (!store[CONTEXT_GLOBAL_KEY]) {
    store[CONTEXT_GLOBAL_KEY] = createContext<FinanceDemoContextValue | null>(null);
  }
  return store[CONTEXT_GLOBAL_KEY];
}

const FinanceDemoContext = getFinanceDemoContext();

const WORKSPACE_QUERY_KEY = ["finance-workspace"] as const;

export function FinanceDemoProvider({ children }: { children: ReactNode }) {
  const [isClient, setIsClient] = useState(false);
  const [authRole, setAuthRole] = useState<AuthRole | null>(null);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerPrefill, setComposerPrefill] = useState<TransactionComposerPrefill | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setIsClient(true);
    const hasMemberFlag = () =>
      typeof window !== "undefined" &&
      window.localStorage.getItem(MEMBER_SESSION_STORAGE_KEY) === "true";

    if (!isSupabaseConfigured) {
      setSessionUser(null);
      setAuthRole(hasMemberFlag() ? "member" : null);
      setIsAuthLoading(false);
      return;
    }

    let active = true;
    void getActiveSessionUser()
      .then((user) => {
        if (!active) return;
        if (user) {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
          }
          setSessionUser(user);
          setAuthRole("treasurer");
        } else {
          setSessionUser(null);
          setAuthRole(hasMemberFlag() ? "member" : null);
        }
        setIsAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setSessionUser(null);
        setAuthRole(hasMemberFlag() ? "member" : null);
        setIsAuthLoading(false);
      });

    const unsubscribe = subscribeAuthStateChange((user) => {
      if (!active) return;
      if (user) {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
        }
        setSessionUser(user);
        setAuthRole("treasurer");
      } else {
        setSessionUser(null);
        setAuthRole(hasMemberFlag() ? "member" : null);
      }
      setIsAuthLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const openComposer = useCallback((prefill?: TransactionComposerPrefill) => {
    setComposerPrefill(prefill ?? null);
    setComposerOpen(true);
  }, []);

  const closeComposer = useCallback(() => {
    setComposerOpen(false);
    setComposerPrefill(null);
  }, []);

  const workspaceQuery = useQuery({
    queryKey: [...WORKSPACE_QUERY_KEY, authRole, sessionUser?.userId ?? "member"],
    queryFn: () => fetchWorkspaceData(authRole ?? "member"),
    enabled: isClient && isSupabaseConfigured && !isAuthLoading && authRole !== null,
    retry: 1,
    staleTime: 30_000,
  });

  const invalidateWorkspace = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
  }, [queryClient]);

  const enterAsMember = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(MEMBER_SESSION_STORAGE_KEY, "true");
    }
    setSessionUser(null);
    setAuthRole("member");
    setIsAuthLoading(false);
  }, []);

  const signInTreasurer = useCallback(async (username: string, password: string) => {
    const user = await signInWithTreasurerUsername(username, password);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
    }
    setSessionUser(user);
    setAuthRole("treasurer");
    return user;
  }, []);

  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
    }
    await signOutTreasurer();
    setSessionUser(null);
    setAuthRole(null);
    setComposerOpen(false);
    setComposerPrefill(null);
    queryClient.removeQueries({ queryKey: WORKSPACE_QUERY_KEY });
    toast.success("Anda telah keluar ke halaman masuk.");
  }, [queryClient]);

  const addTransactionMutation = useMutation({
    mutationFn: async (input: CreateTransactionInput) => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      const { userId } = await requireAuthenticatedSession();

      const { error } = await client.from("transactions").insert({
        user_id: userId,
        type: input.type,
        account_id: input.accountId,
        destination_account_id:
          input.type === "transfer" ? (input.destinationAccountId ?? null) : null,
        category: input.category,
        amount: input.amount,
        note: input.note,
        occurred_on: input.date,
        receipt_name: input.receiptName ?? null,
      });

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await invalidateWorkspace();
      toast.success("Transaksi berhasil disimpan ke Supabase.");
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const addAccountMutation = useMutation({
    mutationFn: async (input: CreateAccountInput) => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      const { userId } = await requireAuthenticatedSession();

      const { error } = await client.from("accounts").insert({
        user_id: userId,
        name: input.name,
        type: input.type,
        subtitle: input.subtitle,
        initial_balance: input.initialBalance,
        current_balance: input.initialBalance,
      });

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await invalidateWorkspace();
      toast.success("Akun baru berhasil disimpan ke Supabase.");
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const updateAccountMutation = useMutation({
    mutationFn: async (input: UpdateAccountInput) => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      await requireAuthenticatedSession();

      const { error } = await client
        .from("accounts")
        .update({
          name: input.name,
          type: input.type,
          subtitle: input.subtitle,
          updated_at: new Date().toISOString(),
        })
        .eq("id", input.id);

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await invalidateWorkspace();
      toast.success("Perubahan akun berhasil disimpan.");
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const reconcileAccountMutation = useMutation({
    mutationFn: async (input: ReconcileAccountInput) => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      const { userId } = await requireAuthenticatedSession();
      const { data: currentAccount, error: fetchError } = await client
        .from("accounts")
        .select("id, current_balance")
        .eq("id", input.accountId)
        .single();

      if (fetchError) {
        throw fetchError;
      }

      const delta = input.actualBalance - Number(currentAccount.current_balance);
      if (delta === 0) {
        return { adjusted: false };
      }

      const { error: insertError } = await client.from("transactions").insert({
        user_id: userId,
        type: delta > 0 ? "income" : "expense",
        account_id: input.accountId,
        destination_account_id: null,
        category: "Rekonsiliasi",
        amount: Math.abs(delta),
        note: input.note?.trim() || "Penyesuaian saldo aktual",
        occurred_on: getLocalTodayIso(),
        receipt_name: null,
      });

      if (insertError) {
        throw insertError;
      }

      return { adjusted: true };
    },
    onSuccess: async (result) => {
      if (!result.adjusted) {
        toast.info("Saldo akun sudah sesuai dengan saldo aktual.");
        return;
      }
      await invalidateWorkspace();
      toast.success("Rekonsiliasi saldo berhasil disimpan ke Supabase.");
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const addBudgetMutation = useMutation({
    mutationFn: async (input: CreateBudgetInput) => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      const { userId } = await requireAuthenticatedSession();

      const { error } = await client.from("budgets").insert({
        user_id: userId,
        name: input.name,
        subtitle: input.subtitle,
        limit_amount: input.limitAmount,
        icon: input.icon,
        color: input.color,
      });

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await invalidateWorkspace();
      toast.success("Kategori anggaran berhasil ditambahkan.");
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const updateBudgetMutation = useMutation({
    mutationFn: async (input: UpdateBudgetInput) => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      await requireAuthenticatedSession();

      const { error } = await client
        .from("budgets")
        .update({
          limit_amount: input.limitAmount,
          subtitle: input.subtitle,
          icon: input.icon,
          color: input.color,
        })
        .eq("id", input.id);

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await invalidateWorkspace();
      toast.success("Batas anggaran berhasil diperbarui.");
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const importInitialExpensesMutation = useMutation({
    mutationFn: async (): Promise<ImportInitialExpensesResult> => {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error("Klien Supabase belum siap.");
      }

      const { userId } = await requireAuthenticatedSession();

      const [existingAccountsRes, existingTransactionsRes] = await Promise.all([
        client.from("accounts").select("id, name").order("id", { ascending: true }),
        client.from("transactions").select("occurred_on, type, amount, category, note"),
      ]);

      if (existingAccountsRes.error) throw existingAccountsRes.error;
      if (existingTransactionsRes.error) throw existingTransactionsRes.error;

      const existingAccounts = existingAccountsRes.data ?? [];
      const matchingAccount = existingAccounts.find(
        (account) =>
          account.name.trim().toLowerCase() === INITIAL_TREASURER_ACCOUNT.name.toLowerCase(),
      );

      let targetAccountId = matchingAccount ? Number(matchingAccount.id) : null;
      let accountCreated = false;

      if (targetAccountId === null) {
        const { data: createdAccount, error: createAccountError } = await client
          .from("accounts")
          .insert({
            user_id: userId,
            name: INITIAL_TREASURER_ACCOUNT.name,
            type: INITIAL_TREASURER_ACCOUNT.type,
            subtitle: INITIAL_TREASURER_ACCOUNT.subtitle,
            initial_balance: INITIAL_TREASURER_ACCOUNT.initialBalance,
            current_balance: INITIAL_TREASURER_ACCOUNT.initialBalance,
          })
          .select("id")
          .single();

        if (createAccountError) {
          throw createAccountError;
        }

        targetAccountId = Number(createdAccount.id);
        accountCreated = true;
      }

      const existingSignatures = new Set(
        (existingTransactionsRes.data ?? [])
          .filter((row) => row.type === "expense")
          .map((row) =>
            buildExpenseSignature({
              occurredOn: row.occurred_on,
              amount: Number(row.amount),
              category: row.category,
              note: row.note,
            }),
          ),
      );

      const missingItems = INITIAL_TREASURER_EXPENSES.filter(
        (item) => !existingSignatures.has(buildExpenseSignature(item)),
      );

      if (missingItems.length > 0) {
        const { error: insertTransactionsError } = await client.from("transactions").insert(
          missingItems.map((item) => ({
            user_id: userId,
            type: "expense" as const,
            account_id: targetAccountId,
            destination_account_id: null,
            category: item.category,
            amount: item.amount,
            note: item.note,
            occurred_on: item.occurredOn,
            receipt_name: null,
          })),
        );

        if (insertTransactionsError) {
          throw insertTransactionsError;
        }
      }

      return {
        insertedCount: missingItems.length,
        accountCreated,
      };
    },
    onSuccess: async (result) => {
      await invalidateWorkspace();
      if (result.insertedCount === 0) {
        toast.info("Seluruh 28 pengeluaran awal sudah tersimpan di transaksi.");
        return;
      }

      toast.success(
        `${result.insertedCount} pengeluaran awal (${formatCurrency(INITIAL_TREASURER_EXPENSE_TOTAL)}) berhasil dimasukkan ke ${INITIAL_TREASURER_ACCOUNT.name}.`,
      );
    },
    onError: (error) => {
      toast.error(formatSupabaseError(error));
    },
  });

  const sessionUserId = sessionUser?.userId ?? workspaceQuery.data?.userId ?? null;
  const accounts = useMemo(() => workspaceQuery.data?.accounts ?? [], [workspaceQuery.data]);
  const transactions = useMemo(
    () => workspaceQuery.data?.transactions ?? [],
    [workspaceQuery.data],
  );
  const rawBudgets = useMemo(() => workspaceQuery.data?.budgets ?? [], [workspaceQuery.data]);

  const isTreasurer = authRole === "treasurer" && sessionUser !== null;
  const displayIdentity = isTreasurer
    ? extractDisplayUsername(sessionUser?.email) || "Bendahara"
    : authRole === "member"
      ? "User Biasa"
      : null;

  const missingInitialExpenseCount = useMemo(() => {
    if (!isTreasurer) {
      return 0;
    }

    const existingSignatures = new Set(
      transactions
        .filter((tx) => tx.type === "expense")
        .map((tx) =>
          buildExpenseSignature({
            occurredOn: tx.date,
            amount: tx.amount,
            category: tx.category,
            note: tx.note,
          }),
        ),
    );

    return INITIAL_TREASURER_EXPENSES.filter(
      (item) => !existingSignatures.has(buildExpenseSignature(item)),
    ).length;
  }, [isTreasurer, transactions]);

  const currentMonthKey = getLocalYearMonth();

  const totalBalance = useMemo(
    () => accounts.reduce((sum, account) => sum + account.balance, 0),
    [accounts],
  );

  const { totalIncome, totalExpense, totalIncomeCount, totalExpenseCount } = useMemo(() => {
    let incomeSum = 0;
    let expenseSum = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const tx of transactions) {
      if (tx.type === "income") {
        incomeSum += tx.amount;
        incomeCount += 1;
      } else if (tx.type === "expense") {
        expenseSum += tx.amount;
        expenseCount += 1;
      }
    }

    return {
      totalIncome: incomeSum,
      totalExpense: expenseSum,
      totalIncomeCount: incomeCount,
      totalExpenseCount: expenseCount,
    };
  }, [transactions]);

  const getCashflowTrend = useCallback(
    (monthsCount: number): CashflowPoint[] => {
      const months = getRecentMonthKeys(monthsCount);
      const totals = new Map(months.map((m) => [m.key, { income: 0, expense: 0 }]));

      for (const tx of transactions) {
        const entry = totals.get(tx.date.slice(0, 7));
        if (!entry) continue;
        if (tx.type === "income") {
          entry.income += tx.amount;
        } else if (tx.type === "expense") {
          entry.expense += tx.amount;
        }
      }

      return months.map((m) => {
        const entry = totals.get(m.key) ?? { income: 0, expense: 0 };
        return {
          month: m.label,
          income: Number((entry.income / 1_000_000).toFixed(2)),
          expense: Number((entry.expense / 1_000_000).toFixed(2)),
        };
      });
    },
    [transactions],
  );

  const cashflowTrend = useMemo(() => getCashflowTrend(6), [getCashflowTrend]);

  const getBudgetsForMonth = useCallback(
    (yearMonth: string): FinanceBudget[] => {
      const spentByCategory = new Map<string, number>();
      for (const tx of transactions) {
        if (tx.type === "expense" && (yearMonth === "all" || tx.date.startsWith(yearMonth))) {
          spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
        }
      }

      return rawBudgets.map((budget) => ({
        ...budget,
        spent: spentByCategory.get(budget.name) ?? 0,
      }));
    },
    [rawBudgets, transactions],
  );

  const budgets = useMemo(
    () => getBudgetsForMonth(currentMonthKey),
    [currentMonthKey, getBudgetsForMonth],
  );

  const refetchWorkspace = useCallback(async () => {
    await workspaceQuery.refetch();
  }, [workspaceQuery]);

  const addTransaction = useCallback(
    async (transaction: CreateTransactionInput) => {
      await addTransactionMutation.mutateAsync(transaction);
    },
    [addTransactionMutation],
  );

  const addAccount = useCallback(
    async (account: CreateAccountInput) => {
      await addAccountMutation.mutateAsync(account);
    },
    [addAccountMutation],
  );

  const updateAccount = useCallback(
    async (account: UpdateAccountInput) => {
      await updateAccountMutation.mutateAsync(account);
    },
    [updateAccountMutation],
  );

  const reconcileAccount = useCallback(
    async (input: ReconcileAccountInput) => {
      await reconcileAccountMutation.mutateAsync(input);
    },
    [reconcileAccountMutation],
  );

  const addBudget = useCallback(
    async (budget: CreateBudgetInput) => {
      await addBudgetMutation.mutateAsync(budget);
    },
    [addBudgetMutation],
  );

  const updateBudget = useCallback(
    async (budget: UpdateBudgetInput) => {
      await updateBudgetMutation.mutateAsync(budget);
    },
    [updateBudgetMutation],
  );

  const importInitialTreasurerExpenses = useCallback(async () => {
    return importInitialExpensesMutation.mutateAsync();
  }, [importInitialExpensesMutation]);

  const errorMessage = !isSupabaseConfigured
    ? "Konfigurasi Supabase belum diisi. Tambahkan VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY."
    : workspaceQuery.error
      ? formatSupabaseError(workspaceQuery.error)
      : null;

  const isLoading =
    !isClient ||
    isAuthLoading ||
    (isSupabaseConfigured && authRole !== null && workspaceQuery.isLoading);

  return (
    <FinanceDemoContext.Provider
      value={{
        authRole,
        isTreasurer,
        displayIdentity,
        sessionUser,
        sessionUserId,
        isAuthLoading,
        accounts,
        transactions,
        budgets,
        totalBalance,
        totalIncome,
        totalExpense,
        totalIncomeCount,
        totalExpenseCount,
        cashflowTrend,
        getCashflowTrend,
        getBudgetsForMonth,
        composerOpen,
        composerPrefill,
        openComposer,
        closeComposer,
        isLoading,
        isFetching: workspaceQuery.isFetching,
        isSavingTransaction: addTransactionMutation.isPending || reconcileAccountMutation.isPending,
        isSavingAccount: addAccountMutation.isPending || updateAccountMutation.isPending,
        isSavingBudget: addBudgetMutation.isPending || updateBudgetMutation.isPending,
        isImportingInitialData: importInitialExpensesMutation.isPending,
        missingInitialExpenseCount,
        errorMessage,
        enterAsMember,
        signInTreasurer,
        signOut,
        refetchWorkspace,
        addTransaction,
        addAccount,
        updateAccount,
        reconcileAccount,
        addBudget,
        updateBudget,
        importInitialTreasurerExpenses,
      }}
    >
      {children}
    </FinanceDemoContext.Provider>
  );
}

export function useFinanceDemo() {
  const context = useContext(FinanceDemoContext);
  if (!context) {
    throw new Error("FinanceDemoProvider is required to use finance data.");
  }
  return context;
}
