import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleArrowDown,
  CircleArrowUp,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Filter,
  Loader2,
  LogOut,
  MoreHorizontal,
  Pencil,
  Plus,
  Scale,
  Search,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { AccountIcon } from "@/components/account-icon";
import {
  AccountFormSheet,
  BudgetFormSheet,
  ReconcileSheet,
  TransactionDetailSheet,
} from "@/components/finance-dialogs";
import { FinanceShell } from "@/components/finance-shell";
import { PatapariLogo } from "@/components/patapari-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatYearMonthLabel, getRecentYearMonthOptions } from "@/lib/date";
import { exportTransactionsToExcel } from "@/lib/export-transactions-excel";
import {
  formatCurrency,
  useFinanceDemo,
  type DemoAccount,
  type DemoTransaction,
  type FinanceBudget,
  type TransactionType,
} from "@/lib/finance-demo";
import {
  INITIAL_TREASURER_ACCOUNT,
  INITIAL_TREASURER_EXPENSE_TOTAL,
  INITIAL_TREASURER_EXPENSES,
} from "@/lib/initial-treasurer-expenses";
import { cn } from "@/lib/utils";

const BALANCE_HIDDEN_STORAGE_KEY = "fp_balance_hidden";
const TRANSACTIONS_PAGE_SIZE = 10;

const typeLabel: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

const cashflowRanges = [
  { months: 3, label: "3 bulan terakhir" },
  { months: 6, label: "6 bulan terakhir" },
  { months: 12, label: "12 bulan terakhir" },
] as const;

function formatShortDate(value: string) {
  if (!value) return "-";
  const normalized = value.includes("T") ? value : `${value}T12:00:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(parsed);
}

function TransactionMark({ type }: { type: TransactionType }) {
  const Icon =
    type === "income" ? ArrowDownLeft : type === "expense" ? ArrowUpRight : ArrowLeftRight;
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        type === "income"
          ? "bg-income/10 text-income"
          : type === "expense"
            ? "bg-expense/10 text-expense"
            : "bg-transfer/10 text-transfer",
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.9} />
    </span>
  );
}

function RecentTransactionRow({
  transaction,
  onSelect,
}: {
  transaction: DemoTransaction;
  onSelect: (transaction: DemoTransaction) => void;
}) {
  const sign = transaction.type === "income" ? "+" : transaction.type === "expense" ? "−" : "";
  const amountClass =
    transaction.type === "income"
      ? "text-income"
      : transaction.type === "expense"
        ? "text-expense"
        : "text-foreground";
  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-3 text-left transition-colors hover:bg-secondary/40 last:border-b-0"
    >
      <TransactionMark type={transaction.type} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{transaction.note}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {transaction.category} <span className="px-1">·</span>{" "}
          {transaction.type === "transfer" && transaction.destination
            ? `${transaction.account} → ${transaction.destination}`
            : transaction.account}
        </p>
      </div>
      <div className="text-right">
        <p className={cn("text-sm font-semibold tabular-nums", amountClass)}>
          {sign}
          {formatCurrency(transaction.amount)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{formatShortDate(transaction.date)}</p>
      </div>
    </button>
  );
}

export function DashboardPage() {
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [chartMonths, setChartMonths] = useState<3 | 6 | 12>(6);
  const [selectedTransaction, setSelectedTransaction] = useState<DemoTransaction | null>(null);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const {
    isTreasurer,
    accounts,
    transactions,
    totalBalance,
    totalIncome,
    totalExpense,
    totalIncomeCount,
    totalExpenseCount,
    getCashflowTrend,
    openComposer,
    isLoading,
    missingInitialExpenseCount,
    isImportingInitialData,
    importInitialTreasurerExpenses,
  } = useFinanceDemo();

  useEffect(() => {
    if (typeof window === "undefined") return;
    setBalanceHidden(window.localStorage.getItem(BALANCE_HIDDEN_STORAGE_KEY) === "true");
  }, []);

  const toggleBalanceHidden = () => {
    setBalanceHidden((hidden) => {
      const next = !hidden;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(BALANCE_HIDDEN_STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  const recent = transactions.slice(0, 5);
  const chartData = useMemo(() => getCashflowTrend(chartMonths), [chartMonths, getCashflowTrend]);
  const selectedRangeLabel =
    cashflowRanges.find((item) => item.months === chartMonths)?.label ?? "6 bulan terakhir";
  const shownAmount = (value: number) => (balanceHidden ? "••••••••" : formatCurrency(value));

  return (
    <FinanceShell
      active="dashboard"
      title="Dashboard"
      description="Ringkasan keuangan Alumni PATAPARI 2019, semua dalam satu pandangan."
    >
      {isTreasurer &&
        !isLoading &&
        missingInitialExpenseCount === INITIAL_TREASURER_EXPENSES.length && (
          <section className="finance-card mb-3 flex w-full min-w-0 flex-wrap items-center justify-between gap-3 p-5 sm:p-6 md:mb-8 md:gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold">
                Impor Catatan Pengeluaran Awal Alumni PATAPARI 2019
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Masukkan {INITIAL_TREASURER_EXPENSES.length} item pengeluaran periode 10–28 November
                2026 (total {formatCurrency(INITIAL_TREASURER_EXPENSE_TOTAL)}) ke akun{" "}
                <span className="font-medium text-foreground">
                  {INITIAL_TREASURER_ACCOUNT.name}
                </span>{" "}
                agar bendahara berikutnya dapat langsung melanjutkan.
              </p>
            </div>
            <Button
              type="button"
              className="h-10 rounded-full px-5 text-sm"
              disabled={isImportingInitialData}
              onClick={() => void importInitialTreasurerExpenses()}
            >
              {isImportingInitialData ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              Impor {INITIAL_TREASURER_EXPENSES.length} Pengeluaran (
              {formatCurrency(INITIAL_TREASURER_EXPENSE_TOTAL)})
            </Button>
          </section>
        )}
      <section className="grid w-full min-w-0 gap-3 md:gap-8 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div className="relative w-full min-w-0 overflow-hidden rounded-xl bg-primary p-5 text-primary-foreground shadow-[0_8px_24px_-6px_oklch(0.13_0_0/0.24)] sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-primary-foreground/5"
          />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-primary-foreground/70">Total saldo</p>
              {isLoading ? (
                <Skeleton className="mt-4 h-10 w-48 bg-primary-foreground/20" />
              ) : (
                <p className="mt-3 break-words text-[30px] font-semibold leading-tight tabular-nums sm:text-[36px]">
                  {shownAmount(totalBalance)}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 rounded-full text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              aria-label={balanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
              title={balanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
              onClick={toggleBalanceHidden}
            >
              {balanceHidden ? <Eye className="size-[18px]" /> : <EyeOff className="size-[18px]" />}
            </Button>
          </div>
          <div className="mt-8 flex items-center gap-2 border-t border-primary-foreground/15 pt-4 text-xs text-primary-foreground/75">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-foreground/10">
              <Wallet className="size-3.5" />
            </span>
            <span>Semua akun</span>
            <span className="ml-auto">
              {isLoading ? "Memuat akun..." : `${accounts.length} akun terhubung`}
            </span>
          </div>
        </div>

        <SummaryCard
          label="Total pemasukan"
          amount={shownAmount(totalIncome)}
          highlight={`${totalIncomeCount} transaksi`}
          suffix="pemasukan tercatat"
          type="income"
          isLoading={isLoading}
        />
        <SummaryCard
          label="Total pengeluaran"
          amount={shownAmount(totalExpense)}
          highlight={`${totalExpenseCount} transaksi`}
          suffix="pengeluaran tercatat"
          type="expense"
          isLoading={isLoading}
        />
      </section>

      <section className="mt-3 grid w-full min-w-0 gap-3 md:mt-8 md:gap-8 xl:grid-cols-12">
        <div className="finance-card w-full min-w-0 p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Arus kas</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pemasukan dan pengeluaran bulanan
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-9 rounded-full bg-background px-3 text-xs">
                  {selectedRangeLabel} <ChevronDown className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {cashflowRanges.map((range) => (
                  <DropdownMenuItem
                    key={range.months}
                    onSelect={() => setChartMonths(range.months)}
                    className={cn(chartMonths === range.months && "font-semibold")}
                  >
                    {range.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="mt-5 flex items-center gap-5 text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full bg-chart-1" />
              Pemasukan
            </span>
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full bg-chart-2" />
              Pengeluaran
            </span>
          </div>
          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickFormatter={(value: number) => `${value} jt`}
                />
                <Tooltip
                  formatter={(value) => [`Rp ${Number(value).toLocaleString("id-ID")} jt`, ""]}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--popover)",
                    color: "var(--popover-foreground)",
                    fontSize: 12,
                  }}
                  labelStyle={{ color: "var(--muted-foreground)", marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Pemasukan"
                  stroke="var(--chart-1)"
                  strokeWidth={2.3}
                  fill="url(#incomeFill)"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Pengeluaran"
                  stroke="var(--chart-2)"
                  strokeWidth={2.3}
                  fill="url(#expenseFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="finance-card w-full min-w-0 p-5 sm:p-6 xl:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Akun & dompet</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Saldo dari seluruh tempat penyimpanan
              </p>
            </div>
            {isTreasurer && (
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full text-muted-foreground"
                aria-label="Menu akun"
                asChild
              >
                <Link to="/settings">
                  <MoreHorizontal className="size-[18px]" />
                </Link>
              </Button>
            )}
          </div>
          <div className="mt-4 divide-y divide-border">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 py-3.5">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                  <Skeleton className="h-4 w-24" />
                </div>
              ))
            ) : accounts.length > 0 ? (
              accounts.map((account) => (
                <div key={account.id} className="flex items-center gap-3 py-3.5">
                  <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-foreground">
                    <AccountIcon type={account.type} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{account.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {account.subtitle}
                    </p>
                  </div>
                  <p className="text-right text-sm font-semibold tabular-nums">
                    {shownAmount(account.balance)}
                  </p>
                </div>
              ))
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {isTreasurer
                    ? "Belum ada akun tersimpan. Tambahkan rekening, dompet digital, atau kas tunai."
                    : "Belum ada akun tersimpan dari bendahara."}
                </p>
                {isTreasurer && (
                  <Button
                    type="button"
                    size="sm"
                    className="mt-3 h-9 rounded-full px-4 text-xs"
                    onClick={() => setAccountSheetOpen(true)}
                  >
                    <Plus className="size-3.5" />
                    Tambah akun pertama
                  </Button>
                )}
              </div>
            )}
          </div>
          {isTreasurer && (
            <Button
              variant="ghost"
              className="mt-2 h-9 w-full justify-between px-1 text-sm font-medium"
              asChild
            >
              <Link to="/settings">
                Lihat semua akun <ChevronRight className="size-4" />
              </Link>
            </Button>
          )}
        </div>
      </section>

      <section className="finance-card mt-3 flex w-full min-w-0 flex-1 flex-col p-5 sm:p-6 md:mt-8">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Transaksi terbaru</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isTreasurer
                ? "Klik transaksi untuk melihat detail atau catat ulang"
                : "Klik transaksi untuk melihat detail"}
            </p>
          </div>
          {isTreasurer && (
            <Button variant="ghost" className="h-9 rounded-full px-3 text-sm" asChild>
              <Link to="/transactions">
                Lihat semua <ChevronRight className="size-4" />
              </Link>
            </Button>
          )}
        </div>
        <div className="mt-2 grid md:grid-cols-2 md:gap-x-8">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 border-b border-border py-3 last:border-b-0"
              >
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            ))
          ) : recent.length > 0 ? (
            recent.map((transaction) => (
              <RecentTransactionRow
                key={transaction.id}
                transaction={transaction}
                onSelect={setSelectedTransaction}
              />
            ))
          ) : (
            <div className="py-8 md:col-span-2">
              <p className="text-sm text-muted-foreground">
                Belum ada transaksi tercatat.{" "}
                {isTreasurer
                  ? accounts.length > 0
                    ? "Catat transaksi pertama Anda sekarang."
                    : "Buat akun terlebih dahulu untuk mulai mencatat transaksi."
                  : "Menunggu pencatatan dari bendahara."}
              </p>
              {isTreasurer && accounts.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 h-9 rounded-full bg-background px-4 text-xs"
                  onClick={() => openComposer()}
                >
                  <Plus className="size-3.5" />
                  Catat transaksi pertama
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      <TransactionDetailSheet
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />

      {isTreasurer && (
        <AccountFormSheet
          open={accountSheetOpen}
          editingAccount={null}
          onOpenChange={setAccountSheetOpen}
        />
      )}
    </FinanceShell>
  );
}

function SummaryCard({
  label,
  amount,
  highlight,
  suffix,
  type,
  isLoading,
}: {
  label: string;
  amount: string;
  highlight: string;
  suffix: string;
  type: "income" | "expense";
  isLoading: boolean;
}) {
  const Icon = type === "income" ? CircleArrowDown : CircleArrowUp;
  return (
    <div className="finance-card w-full min-w-0 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="max-w-[190px] text-sm text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full",
            type === "income" ? "bg-income/10 text-income" : "bg-expense/10 text-expense",
          )}
        >
          <Icon className="size-[18px]" />
        </span>
      </div>
      {isLoading ? (
        <Skeleton className="mt-5 h-8 w-40" />
      ) : (
        <p className="mt-4 break-words text-[24px] font-semibold leading-tight tabular-nums sm:text-[28px]">
          {amount}
        </p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        <span className={cn("font-semibold", type === "income" ? "text-income" : "text-expense")}>
          {highlight}
        </span>{" "}
        {suffix}
      </p>
    </div>
  );
}

export function TransactionsPage() {
  const { accounts, transactions, isLoading } = useFinanceDemo();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [sortByAmount, setSortByAmount] = useState(false);
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<DemoTransaction | null>(null);

  const filteredTransactions = useMemo(() => {
    const filtered = transactions.filter((item) => {
      const matchesQuery = `${item.note} ${item.category} ${item.account} ${item.destination ?? ""}`
        .toLocaleLowerCase("id-ID")
        .includes(query.toLocaleLowerCase("id-ID"));
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      const matchesAccount =
        accountFilter === "all" ||
        item.account === accountFilter ||
        item.destination === accountFilter;
      return matchesQuery && matchesType && matchesAccount;
    });
    return sortByAmount ? [...filtered].sort((a, b) => b.amount - a.amount) : filtered;
  }, [accountFilter, query, sortByAmount, transactions, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / TRANSACTIONS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedTransactions = useMemo(() => {
    const start = (currentPage - 1) * TRANSACTIONS_PAGE_SIZE;
    return filteredTransactions.slice(start, start + TRANSACTIONS_PAGE_SIZE);
  }, [currentPage, filteredTransactions]);

  const handleResetFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setAccountFilter("all");
    setSortByAmount(false);
    setPage(1);
  };

  const handleDownloadExcel = async () => {
    if (filteredTransactions.length === 0 || isExporting) {
      return;
    }

    const activeFilters: string[] = [];
    if (typeFilter !== "all") {
      activeFilters.push(`Tipe: ${typeLabel[typeFilter as TransactionType]}`);
    }
    if (accountFilter !== "all") {
      activeFilters.push(`Akun: ${accountFilter}`);
    }
    if (query.trim()) {
      activeFilters.push(`Cari: "${query.trim()}"`);
    }

    setIsExporting(true);
    try {
      const fileName = await exportTransactionsToExcel(filteredTransactions, {
        filterSummary: activeFilters.length > 0 ? activeFilters.join(" · ") : "Semua transaksi",
      });
      toast.success(`Laporan Excel berhasil diunduh (${fileName}).`);
    } catch {
      toast.error("Gagal membuat file Excel. Silakan coba lagi.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <FinanceShell
      active="transactions"
      title="Transaksi"
      description="Lihat dan telusuri semua mutasi keuangan Alumni PATAPARI 2019."
    >
      <section className="finance-card flex w-full min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full min-w-0 lg:max-w-[440px] lg:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Cari catatan atau kategori..."
              aria-label="Cari transaksi"
              className="h-10 rounded-full pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <label className="sr-only" htmlFor="filter-type">
              Jenis transaksi
            </label>
            <select
              id="filter-type"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setPage(1);
              }}
              className="h-10 min-w-0 rounded-full border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="all">Semua tipe</option>
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
              <option value="transfer">Transfer</option>
            </select>
            <label className="sr-only" htmlFor="filter-account">
              Akun
            </label>
            <select
              id="filter-account"
              value={accountFilter}
              onChange={(event) => {
                setAccountFilter(event.target.value);
                setPage(1);
              }}
              className="h-10 min-w-0 rounded-full border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="all">Semua akun</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.name}>
                  {account.name}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              className="h-10 rounded-full bg-background px-4 text-sm"
              onClick={handleResetFilters}
            >
              <Filter className="size-4" /> Reset
            </Button>
            <Button
              variant="default"
              className="h-10 rounded-full px-4 text-sm"
              onClick={() => void handleDownloadExcel()}
              disabled={isLoading || isExporting || filteredTransactions.length === 0}
            >
              {isExporting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              {isExporting ? "Menyiapkan..." : "Download Excel"}
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>
            {isLoading
              ? "Memuat transaksi..."
              : `${filteredTransactions.length} transaksi ditemukan`}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 rounded-full px-2 text-xs"
            onClick={() => {
              setSortByAmount((value) => !value);
              setPage(1);
            }}
          >
            <SlidersHorizontal className="size-3.5" />
            Urutkan: {sortByAmount ? "Nominal" : "Terbaru"}
          </Button>
        </div>
        <div className="finance-scrollbar w-full flex-1 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-y border-border bg-secondary/60 text-xs font-medium text-muted-foreground">
                <th className="px-5 py-3 font-medium">Transaksi</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 font-medium">Akun</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-5 py-3 text-right font-medium">Nominal</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-b border-border last:border-b-0">
                    <td className="px-5 py-3.5">
                      <Skeleton className="h-5 w-44" />
                    </td>
                    <td className="px-4 py-3.5">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-4 py-3.5">
                      <Skeleton className="h-4 w-20" />
                    </td>
                    <td className="px-4 py-3.5">
                      <Skeleton className="h-4 w-16" />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Skeleton className="ml-auto h-4 w-24" />
                    </td>
                  </tr>
                ))
              ) : (
                <>
                  {pagedTransactions.map((transaction) => {
                    const amountClass =
                      transaction.type === "income"
                        ? "text-income"
                        : transaction.type === "expense"
                          ? "text-expense"
                          : "text-foreground";
                    const amountPrefix =
                      transaction.type === "income"
                        ? "+"
                        : transaction.type === "expense"
                          ? "−"
                          : "";
                    return (
                      <tr
                        key={transaction.id}
                        tabIndex={0}
                        role="button"
                        aria-label={`Detail ${transaction.note}`}
                        onClick={() => setSelectedTransaction(transaction)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedTransaction(transaction);
                          }
                        }}
                        className="cursor-pointer border-b border-border last:border-b-0 hover:bg-secondary/40 focus:bg-secondary/50 focus:outline-none"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <TransactionMark type={transaction.type} />
                            <div>
                              <p className="text-sm font-medium">{transaction.note}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {typeLabel[transaction.type]}
                                {transaction.receiptName ? ` · ${transaction.receiptName}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-sm">{transaction.category}</td>
                        <td className="px-4 py-3.5 text-sm">
                          {transaction.type === "transfer"
                            ? `${transaction.account} → ${transaction.destination ?? ""}`
                            : transaction.account}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted-foreground">
                          {formatShortDate(transaction.date)}
                        </td>
                        <td
                          className={cn(
                            "px-5 py-3.5 text-right text-sm font-semibold tabular-nums",
                            amountClass,
                          )}
                        >
                          {amountPrefix}
                          {formatCurrency(transaction.amount)}
                        </td>
                      </tr>
                    );
                  })}
                  {pagedTransactions.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-14 text-center text-sm text-muted-foreground"
                      >
                        Tidak ada transaksi yang cocok.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>
            Menampilkan {pagedTransactions.length} dari {filteredTransactions.length} transaksi
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="size-8 rounded-full bg-background"
              aria-label="Halaman sebelumnya"
              disabled={currentPage <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-[48px] text-center font-medium text-foreground">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8 rounded-full bg-background"
              aria-label="Halaman berikutnya"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <TransactionDetailSheet
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </FinanceShell>
  );
}

export function BudgetsPage() {
  const { getBudgetsForMonth, isLoading, isTreasurer } = useFinanceDemo();
  const [selectedPeriod, setSelectedPeriod] = useState("all");
  const [budgetSheetOpen, setBudgetSheetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<FinanceBudget | null>(null);

  const periodOptions = useMemo(
    () => [{ key: "all", label: "Semua waktu" }, ...getRecentYearMonthOptions(4)],
    [],
  );
  const activeBudgets = useMemo(
    () => getBudgetsForMonth(selectedPeriod),
    [getBudgetsForMonth, selectedPeriod],
  );
  const existingBudgetNames = useMemo(
    () => activeBudgets.map((item) => item.name),
    [activeBudgets],
  );
  const selectedPeriodLabel =
    selectedPeriod === "all" ? "Semua waktu" : formatYearMonthLabel(selectedPeriod);

  const totalLimit = activeBudgets.reduce((total, item) => total + item.limit, 0);
  const totalSpent = activeBudgets.reduce((total, item) => total + item.spent, 0);
  const remaining = totalLimit - totalSpent;
  const usedPercent = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  const openCreateBudget = () => {
    setEditingBudget(null);
    setBudgetSheetOpen(true);
  };

  const openEditBudget = (budget: FinanceBudget) => {
    setEditingBudget(budget);
    setBudgetSheetOpen(true);
  };

  return (
    <FinanceShell
      active="budgets"
      title="Anggaran"
      description="Atur batas pengeluaran dan pantau realisasi tiap kategori."
    >
      <section className="grid w-full min-w-0 gap-3 sm:grid-cols-3 md:gap-8">
        <BudgetSummary
          label="Total anggaran"
          amount={formatCurrency(totalLimit)}
          detail={`${activeBudgets.length} kategori aktif`}
          isLoading={isLoading}
        />
        <BudgetSummary
          label="Sudah terpakai"
          amount={formatCurrency(totalSpent)}
          detail={`${usedPercent}% dari anggaran`}
          isLoading={isLoading}
        />
        <BudgetSummary
          label="Sisa anggaran"
          amount={formatCurrency(remaining)}
          detail={selectedPeriod === "all" ? "Total sisa batas anggaran" : "Pada periode terpilih"}
          isLoading={isLoading}
        />
      </section>

      <section className="finance-card mt-3 flex w-full min-w-0 flex-1 flex-col md:mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold">Anggaran kategori</h2>
            <p className="mt-1 text-sm capitalize text-muted-foreground">{selectedPeriodLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="h-9 rounded-full bg-background px-3 text-xs capitalize"
                >
                  {selectedPeriodLabel} <ChevronDown className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {periodOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.key}
                    onSelect={() => setSelectedPeriod(option.key)}
                    className={cn("capitalize", selectedPeriod === option.key && "font-semibold")}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {isTreasurer && (
              <Button className="h-9 rounded-full px-4 text-xs" onClick={openCreateBudget}>
                <Plus className="size-3.5" />
                Tambah anggaran
              </Button>
            )}
          </div>
        </div>
        <div className="divide-y divide-border px-5 sm:px-6">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-6 py-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
                <Skeleton className="h-4 w-44" />
              </div>
            ))
          ) : activeBudgets.length > 0 ? (
            activeBudgets.map((budget) => {
              const progress =
                budget.limit > 0
                  ? Math.min(100, Math.round((budget.spent / budget.limit) * 100))
                  : 0;
              const overBudget = budget.spent > budget.limit;
              return (
                <div
                  key={budget.id}
                  className={cn(
                    "grid gap-3 py-5 sm:items-center sm:gap-6",
                    isTreasurer
                      ? "sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                      : "sm:grid-cols-[minmax(0,1fr)_auto]",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-full text-primary-foreground",
                        budget.color,
                      )}
                    >
                      {budget.icon === "food" ? (
                        <ArrowDownRight className="size-[18px]" />
                      ) : budget.icon === "transport" ? (
                        <ArrowLeftRight className="size-[18px]" />
                      ) : budget.icon === "shopping" ? (
                        <Wallet className="size-[18px]" />
                      ) : budget.icon === "bills" ? (
                        <CreditCard className="size-[18px]" />
                      ) : (
                        <CircleArrowDown className="size-[18px]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{budget.name}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {budget.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="sm:w-[240px]">
                    <div className="mb-2 flex items-baseline justify-between gap-3 text-xs">
                      <span
                        className={cn("font-semibold tabular-nums", overBudget && "text-expense")}
                      >
                        {formatCurrency(budget.spent)}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        dari {formatCurrency(budget.limit)}
                      </span>
                    </div>
                    <Progress value={progress} className="h-1.5 bg-secondary" />
                  </div>
                  {isTreasurer && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 justify-self-end rounded-full text-muted-foreground"
                      aria-label={`Edit anggaran ${budget.name}`}
                      title={`Edit anggaran ${budget.name}`}
                      onClick={() => openEditBudget(budget)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                </div>
              );
            })
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {isTreasurer
                ? "Belum ada anggaran kategori. Klik Tambah anggaran untuk memulai."
                : "Belum ada anggaran kategori yang ditetapkan oleh bendahara."}
            </p>
          )}
        </div>
      </section>

      {isTreasurer && (
        <BudgetFormSheet
          open={budgetSheetOpen}
          editingBudget={editingBudget}
          existingNames={existingBudgetNames}
          onOpenChange={setBudgetSheetOpen}
        />
      )}
    </FinanceShell>
  );
}

function BudgetSummary({
  label,
  amount,
  detail,
  isLoading,
}: {
  label: string;
  amount: string;
  detail: string;
  isLoading: boolean;
}) {
  return (
    <div className="finance-card w-full min-w-0 p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      {isLoading ? (
        <Skeleton className="mt-4 h-7 w-36" />
      ) : (
        <p className="mt-3 break-words text-[23px] font-semibold tabular-nums">{amount}</p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

export function SettingsPage() {
  const {
    accounts,
    totalBalance,
    displayIdentity,
    sessionUserId,
    isLoading,
    missingInitialExpenseCount,
    isImportingInitialData,
    importInitialTreasurerExpenses,
    signOut,
  } = useFinanceDemo();
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<DemoAccount | null>(null);
  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [reconcileAccountId, setReconcileAccountId] = useState<number | null>(null);

  const accountTypeLabel = (type: string) =>
    type === "cash"
      ? "Tunai"
      : type === "ewallet"
        ? "Dompet digital"
        : type === "credit_card"
          ? "Kartu kredit"
          : "Rekening bank";

  const openCreateAccount = () => {
    setEditingAccount(null);
    setAccountSheetOpen(true);
  };

  const openEditAccount = (account: DemoAccount) => {
    setEditingAccount(account);
    setAccountSheetOpen(true);
  };

  const openReconcile = (accountId: number | null = null) => {
    setReconcileAccountId(accountId);
    setReconcileOpen(true);
  };

  const handleCopySession = async () => {
    if (!sessionUserId) return;
    try {
      await navigator.clipboard.writeText(sessionUserId);
      toast.success("ID sesi Supabase disalin.");
    } catch {
      toast.error("Gagal menyalin ID sesi.");
    }
  };

  return (
    <FinanceShell
      active="settings"
      title="Pengaturan"
      description="Kelola akun, dompet, dan preferensi keuangan Alumni PATAPARI 2019."
    >
      <section className="grid w-full min-w-0 flex-1 gap-3 md:gap-8 xl:grid-cols-12">
        <div className="finance-card flex w-full min-w-0 flex-col xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-semibold">Akun & dompet</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {accounts.length} akun · Total {formatCurrency(totalBalance)}
              </p>
            </div>
            <Button className="h-9 rounded-full px-4 text-sm" onClick={openCreateAccount}>
              <span className="text-base leading-none">+</span> Tambah akun
            </Button>
          </div>
          <div className="divide-y divide-border px-5 sm:px-6">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex min-h-[76px] items-center gap-3 py-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                  <Skeleton className="h-4 w-24" />
                </div>
              ))
            ) : accounts.length > 0 ? (
              accounts.map((account) => (
                <div key={account.id} className="flex min-h-[76px] items-center gap-3 py-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <AccountIcon type={account.type} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{account.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {account.subtitle}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatCurrency(account.balance)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {accountTypeLabel(account.type)}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 rounded-full text-muted-foreground"
                        aria-label={`Opsi ${account.name}`}
                      >
                        <MoreHorizontal className="size-[18px]" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => openEditAccount(account)}>
                        <Pencil className="size-4" />
                        Edit akun
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => openReconcile(account.id)}>
                        <Scale className="size-4" />
                        Rekonsiliasi saldo
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Belum ada akun tersimpan. Tambahkan rekening, dompet digital, atau kas tunai.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="mt-3 h-9 rounded-full px-4 text-xs"
                  onClick={() => setAccountSheetOpen(true)}
                >
                  <Plus className="size-3.5" />
                  Tambah akun pertama
                </Button>
              </div>
            )}
          </div>
        </div>

        <div
          className={cn(
            "w-full min-w-0 content-start gap-3 md:gap-8 xl:col-span-4",
            !isLoading && missingInitialExpenseCount > 0 ? "grid" : "hidden md:grid",
          )}
        >
          <div className="finance-card hidden p-5 sm:p-6 md:block">
            <h2 className="text-base font-semibold">Profil</h2>
            <div className="mt-5 flex items-center gap-3">
              <PatapariLogo className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">PATAPARI COST</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {displayIdentity ??
                    (sessionUserId
                      ? `Sesi Supabase: ${sessionUserId.slice(0, 8)}...`
                      : "Alumni PATAPARI 2019")}
                </p>
              </div>
              {sessionUserId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 rounded-full text-muted-foreground"
                  aria-label="Salin ID sesi"
                  onClick={() => void handleCopySession()}
                >
                  <Copy className="size-4" />
                </Button>
              )}
            </div>
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Mata uang utama</p>
              <div className="mt-2 flex items-center justify-between text-sm font-medium">
                <span>Rupiah Indonesia</span>
                <span className="text-muted-foreground">IDR · Rp</span>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-4 h-10 w-full rounded-full bg-background"
                onClick={() => void signOut()}
              >
                <LogOut className="size-4" />
                Keluar akun bendahara
              </Button>
            </div>
          </div>
          {!isLoading && missingInitialExpenseCount > 0 && (
            <div className="finance-card p-5 sm:p-6">
              <h2 className="text-base font-semibold">Impor pengeluaran awal</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Tersedia {missingInitialExpenseCount} dari {INITIAL_TREASURER_EXPENSES.length}{" "}
                catatan pengeluaran awal (total {formatCurrency(INITIAL_TREASURER_EXPENSE_TOTAL)})
                untuk dimasukkan ke akun {INITIAL_TREASURER_ACCOUNT.name}.
              </p>
              <Button
                type="button"
                className="mt-4 h-10 w-full rounded-full"
                disabled={isImportingInitialData}
                onClick={() => void importInitialTreasurerExpenses()}
              >
                {isImportingInitialData ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                Impor ke {INITIAL_TREASURER_ACCOUNT.name}
              </Button>
            </div>
          )}
          <div className="finance-card hidden p-5 sm:p-6 md:block">
            <h2 className="text-base font-semibold">Rekonsiliasi saldo</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Cocokkan saldo akun dengan jumlah aktual yang tersedia.
            </p>
            <Button
              variant="outline"
              className="mt-4 h-10 w-full rounded-full bg-background"
              disabled={accounts.length === 0}
              onClick={() => openReconcile(accounts[0]?.id ?? null)}
            >
              Mulai rekonsiliasi <ChevronDown className="size-4 -rotate-90" />
            </Button>
          </div>
        </div>
      </section>

      <AccountFormSheet
        open={accountSheetOpen}
        editingAccount={editingAccount}
        onOpenChange={setAccountSheetOpen}
      />

      <ReconcileSheet
        open={reconcileOpen}
        initialAccountId={reconcileAccountId}
        onOpenChange={setReconcileOpen}
      />
    </FinanceShell>
  );
}
