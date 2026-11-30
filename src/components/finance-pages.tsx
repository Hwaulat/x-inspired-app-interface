import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  ChevronDown,
  ChevronRight,
  CircleArrowDown,
  CircleArrowUp,
  CreditCard,
  Eye,
  EyeOff,
  Filter,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Smartphone,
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

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { FinanceShell } from "@/components/finance-shell";
import {
  demoAccounts,
  formatCurrency,
  useFinanceDemo,
  type DemoTransaction,
  type TransactionType,
} from "@/lib/finance-demo";
import { cn } from "@/lib/utils";

const monthTrend = [
  { month: "Jun", income: 8.4, expense: 5.2 },
  { month: "Jul", income: 9.1, expense: 6.4 },
  { month: "Agu", income: 10.2, expense: 6.1 },
  { month: "Sep", income: 9.8, expense: 7.3 },
  { month: "Okt", income: 11.4, expense: 6.7 },
  { month: "Nov", income: 12.75, expense: 7.25 },
];

const budgetRows = [
  { name: "Makanan & Minuman", subtitle: "Makan, kopi, dan belanja dapur", spent: 1_850_000, limit: 2_500_000, icon: "food", color: "bg-chart-1" },
  { name: "Transportasi", subtitle: "Bensin, parkir, dan perjalanan", spent: 840_000, limit: 1_200_000, icon: "transport", color: "bg-chart-4" },
  { name: "Belanja", subtitle: "Kebutuhan rumah dan pribadi", spent: 1_240_000, limit: 1_500_000, icon: "shopping", color: "bg-chart-3" },
  { name: "Tagihan", subtitle: "Internet, listrik, dan langganan", spent: 960_000, limit: 1_400_000, icon: "bills", color: "bg-chart-5" },
  { name: "Kesehatan", subtitle: "Obat dan perawatan", spent: 520_000, limit: 1_000_000, icon: "health", color: "bg-chart-2" },
];

const typeLabel: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(new Date(`${value}T12:00:00`));
}

function TransactionMark({ type }: { type: TransactionType }) {
  const Icon = type === "income" ? ArrowDownLeft : type === "expense" ? ArrowUpRight : ArrowLeftRight;
  return (
    <span className={cn(
      "flex size-10 shrink-0 items-center justify-center rounded-full",
      type === "income" ? "bg-income/10 text-income" : type === "expense" ? "bg-expense/10 text-expense" : "bg-transfer/10 text-transfer",
    )}>
      <Icon className="size-[18px]" strokeWidth={1.9} />
    </span>
  );
}

function RecentTransactionRow({ transaction }: { transaction: DemoTransaction }) {
  const sign = transaction.type === "income" ? "+" : transaction.type === "expense" ? "−" : "";
  const amountClass = transaction.type === "income" ? "text-income" : transaction.type === "expense" ? "text-expense" : "text-foreground";
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-3 last:border-b-0">
      <TransactionMark type={transaction.type} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{transaction.note}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{transaction.category} <span className="px-1">·</span> {transaction.account}</p>
      </div>
      <div className="text-right">
        <p className={cn("text-sm font-semibold tabular-nums", amountClass)}>{sign}{formatCurrency(transaction.amount)}</p>
        <p className="mt-1 text-xs text-muted-foreground">{formatShortDate(transaction.date)}</p>
      </div>
    </div>
  );
}

function AccountIcon({ type }: { type: string }) {
  const Icon = type === "cash" ? Banknote : type === "ewallet" ? Smartphone : type === "credit_card" ? CreditCard : Wallet;
  return <Icon className="size-[18px]" strokeWidth={1.8} />;
}

export function DashboardPage() {
  const [balanceHidden, setBalanceHidden] = useState(false);
  const { transactions } = useFinanceDemo();
  const recent = transactions.slice(0, 5);
  const shownAmount = (value: number) => balanceHidden ? "••••••••" : formatCurrency(value);

  return (
    <FinanceShell active="dashboard" title="Dashboard" description="Ringkasan keuanganmu, semua dalam satu pandangan.">
      <section className="grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div className="relative overflow-hidden rounded-lg bg-primary p-5 text-primary-foreground sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-primary-foreground/70">Total saldo</p>
              <p className="mt-3 break-words text-[30px] font-semibold leading-tight tabular-nums sm:text-[36px]">{shownAmount(24_850_000)}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 rounded-full text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              aria-label={balanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
              title={balanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
              onClick={() => setBalanceHidden((hidden) => !hidden)}
            >
              {balanceHidden ? <Eye className="size-[18px]" /> : <EyeOff className="size-[18px]" />}
            </Button>
          </div>
          <div className="mt-8 flex items-center gap-2 border-t border-primary-foreground/15 pt-4 text-xs text-primary-foreground/75">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-foreground/10"><Wallet className="size-3.5" /></span>
            <span>Semua akun</span>
            <span className="ml-auto">4 akun terhubung</span>
          </div>
        </div>

        <SummaryCard label="Pemasukan bulan ini" amount={shownAmount(12_750_000)} change="+12,8%" type="income" />
        <SummaryCard label="Pengeluaran bulan ini" amount={shownAmount(7_245_500)} change="−4,2%" type="expense" />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-12">
        <div className="rounded-lg border border-border bg-card p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Arus kas</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pemasukan dan pengeluaran bulanan</p>
            </div>
            <Button variant="outline" className="h-9 rounded-full bg-background px-3 text-xs">
              6 bulan terakhir <ChevronDown className="size-3.5" />
            </Button>
          </div>
          <div className="mt-5 flex items-center gap-5 text-xs">
            <span className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full bg-chart-1" />Pemasukan</span>
            <span className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full bg-chart-2" />Pengeluaran</span>
          </div>
          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthTrend} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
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
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(value: number) => `${value} jt`} />
                <Tooltip
                  formatter={(value) => [`Rp ${Number(value).toLocaleString("id-ID")} jt`, ""]}
                  contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", backgroundColor: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
                  labelStyle={{ color: "var(--muted-foreground)", marginBottom: 4 }}
                />
                <Area type="monotone" dataKey="income" name="Pemasukan" stroke="var(--chart-1)" strokeWidth={2.3} fill="url(#incomeFill)" />
                <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="var(--chart-2)" strokeWidth={2.3} fill="url(#expenseFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 sm:p-6 xl:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Akun & dompet</h2>
              <p className="mt-1 text-sm text-muted-foreground">Saldo dari seluruh tempat penyimpanan</p>
            </div>
            <Button variant="ghost" size="icon" className="size-8 rounded-full text-muted-foreground" aria-label="Menu akun">
              <MoreHorizontal className="size-[18px]" />
            </Button>
          </div>
          <div className="mt-4 divide-y divide-border">
            {demoAccounts.map((account) => (
              <div key={account.name} className="flex items-center gap-3 py-3.5">
                <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-foreground"><AccountIcon type={account.type} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{account.name}</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{account.subtitle}</p>
                </div>
                <p className="text-right text-sm font-semibold tabular-nums">{shownAmount(account.balance)}</p>
              </div>
            ))}
          </div>
          <Button variant="ghost" className="mt-2 h-9 w-full justify-between px-1 text-sm font-medium">
            Lihat semua akun <ChevronRight className="size-4" />
          </Button>
        </div>
      </section>

      <section className="mt-6 rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Transaksi terbaru</h2>
            <p className="mt-1 text-sm text-muted-foreground">Aktivitas keuangan terakhirmu</p>
          </div>
          <Button variant="ghost" className="h-9 rounded-full px-3 text-sm" asChild>
            <Link to="/transactions">Lihat semua <ChevronRight className="size-4" /></Link>
          </Button>
        </div>
        <div className="mt-2 grid md:grid-cols-2 md:gap-x-8">
          {recent.map((transaction) => <RecentTransactionRow key={transaction.id} transaction={transaction} />)}
        </div>
      </section>
    </FinanceShell>
  );
}

function SummaryCard({ label, amount, change, type }: { label: string; amount: string; change: string; type: "income" | "expense" }) {
  const Icon = type === "income" ? CircleArrowDown : CircleArrowUp;
  return (
    <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="max-w-[190px] text-sm text-muted-foreground">{label}</p>
        <span className={cn("flex size-9 items-center justify-center rounded-full", type === "income" ? "bg-income/10 text-income" : "bg-expense/10 text-expense")}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-4 break-words text-[24px] font-semibold leading-tight tabular-nums sm:text-[28px]">{amount}</p>
      <p className="mt-3 text-xs text-muted-foreground"><span className={cn("font-semibold", type === "income" ? "text-income" : "text-expense")}>{change}</span> dari bulan lalu</p>
    </div>
  );
}

export function TransactionsPage() {
  const { transactions } = useFinanceDemo();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [sortByAmount, setSortByAmount] = useState(false);

  const filteredTransactions = useMemo(() => {
    const filtered = transactions.filter((item) => {
      const matchesQuery = `${item.note} ${item.category} ${item.account}`.toLocaleLowerCase("id-ID").includes(query.toLocaleLowerCase("id-ID"));
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      const matchesAccount = accountFilter === "all" || item.account === accountFilter || item.destination === accountFilter;
      return matchesQuery && matchesType && matchesAccount;
    });
    return sortByAmount ? [...filtered].sort((a, b) => b.amount - a.amount) : filtered;
  }, [accountFilter, query, sortByAmount, transactions, typeFilter]);

  return (
    <FinanceShell active="transactions" title="Transaksi" description="Lihat dan telusuri semua mutasi keuanganmu.">
      <section className="rounded-lg border border-border bg-card">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-[360px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari catatan atau kategori..." aria-label="Cari transaksi" className="h-10 rounded-full pl-9" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <label className="sr-only" htmlFor="filter-type">Jenis transaksi</label>
            <select id="filter-type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-10 min-w-0 rounded-full border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring">
              <option value="all">Semua tipe</option>
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
              <option value="transfer">Transfer</option>
            </select>
            <label className="sr-only" htmlFor="filter-account">Akun</label>
            <select id="filter-account" value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)} className="h-10 min-w-0 rounded-full border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring">
              <option value="all">Semua akun</option>
              {demoAccounts.map((account) => <option key={account.name} value={account.name}>{account.name}</option>)}
            </select>
            <Button variant="outline" className="col-span-2 h-10 rounded-full bg-background px-4 text-sm sm:col-span-1"><Filter className="size-4" /> Filter</Button>
          </div>
        </div>
        <div className="flex items-center justify-between px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>{filteredTransactions.length} transaksi ditemukan</span>
          <Button variant="ghost" size="sm" className="h-8 rounded-full px-2 text-xs" onClick={() => setSortByAmount((value) => !value)}>
            <SlidersHorizontal className="size-3.5" />
            Urutkan: {sortByAmount ? "Nominal" : "Terbaru"}
          </Button>
        </div>
        <div className="finance-scrollbar overflow-x-auto">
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
              {filteredTransactions.map((transaction) => {
                const amountClass = transaction.type === "income" ? "text-income" : transaction.type === "expense" ? "text-expense" : "text-foreground";
                const amountPrefix = transaction.type === "income" ? "+" : transaction.type === "expense" ? "−" : "";
                return (
                  <tr key={transaction.id} className="border-b border-border last:border-b-0 hover:bg-secondary/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3"><TransactionMark type={transaction.type} /><div><p className="text-sm font-medium">{transaction.note}</p><p className="mt-1 text-xs text-muted-foreground">{typeLabel[transaction.type]}</p></div></div>
                    </td>
                    <td className="px-4 py-3.5 text-sm">{transaction.category}</td>
                    <td className="px-4 py-3.5 text-sm">{transaction.type === "transfer" ? `${transaction.account} → ${transaction.destination ?? ""}` : transaction.account}</td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{formatShortDate(transaction.date)}</td>
                    <td className={cn("px-5 py-3.5 text-right text-sm font-semibold tabular-nums", amountClass)}>{amountPrefix}{formatCurrency(transaction.amount)}</td>
                  </tr>
                );
              })}
              {filteredTransactions.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-14 text-center text-sm text-muted-foreground">Tidak ada transaksi yang cocok.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>Menampilkan {filteredTransactions.length} dari {transactions.length}</span>
          <Button variant="outline" size="sm" className="h-8 rounded-full bg-background px-3" disabled>1 / 1</Button>
        </div>
      </section>
    </FinanceShell>
  );
}

export function BudgetsPage() {
  const totalLimit = budgetRows.reduce((total, item) => total + item.limit, 0);
  const totalSpent = budgetRows.reduce((total, item) => total + item.spent, 0);
  const remaining = totalLimit - totalSpent;

  return (
    <FinanceShell active="budgets" title="Anggaran" description="Atur batas pengeluaran dan jaga rencana bulananmu.">
      <section className="grid gap-4 sm:grid-cols-3">
        <BudgetSummary label="Total anggaran" amount={formatCurrency(totalLimit)} detail="5 kategori aktif" />
        <BudgetSummary label="Sudah terpakai" amount={formatCurrency(totalSpent)} detail={`${Math.round((totalSpent / totalLimit) * 100)}% dari anggaran`} />
        <BudgetSummary label="Sisa anggaran" amount={formatCurrency(remaining)} detail="Hingga akhir bulan" />
      </section>

      <section className="mt-6 rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold">Anggaran kategori</h2>
            <p className="mt-1 text-sm text-muted-foreground">November 2026</p>
          </div>
          <Button variant="outline" className="h-9 rounded-full bg-background px-3 text-xs">Bulanan <ChevronDown className="size-3.5" /></Button>
        </div>
        <div className="divide-y divide-border px-5 sm:px-6">
          {budgetRows.map((budget) => {
            const progress = Math.min(100, Math.round((budget.spent / budget.limit) * 100));
            const overBudget = budget.spent > budget.limit;
            return (
              <div key={budget.name} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-primary-foreground", budget.color)}>
                    {budget.icon === "food" ? <ArrowDownRight className="size-[18px]" /> : budget.icon === "transport" ? <ArrowLeftRight className="size-[18px]" /> : budget.icon === "shopping" ? <Wallet className="size-[18px]" /> : budget.icon === "bills" ? <CreditCard className="size-[18px]" /> : <CircleArrowDown className="size-[18px]" />}
                  </span>
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{budget.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{budget.subtitle}</p></div>
                </div>
                <div className="sm:w-[260px]">
                  <div className="mb-2 flex items-baseline justify-between gap-3 text-xs">
                    <span className={cn("font-semibold tabular-nums", overBudget && "text-expense")}>{formatCurrency(budget.spent)}</span>
                    <span className="shrink-0 text-muted-foreground">dari {formatCurrency(budget.limit)}</span>
                  </div>
                  <Progress value={progress} className="h-1.5 bg-secondary" />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </FinanceShell>
  );
}

function BudgetSummary({ label, amount, detail }: { label: string; amount: string; detail: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-3 break-words text-[23px] font-semibold tabular-nums">{amount}</p>
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

export function SettingsPage() {
  const totalBalance = demoAccounts.reduce((total, account) => total + account.balance, 0);
  const accountType = (type: string) => type === "cash" ? "Tunai" : type === "ewallet" ? "Dompet digital" : type === "credit_card" ? "Kartu kredit" : "Rekening bank";

  return (
    <FinanceShell active="settings" title="Pengaturan" description="Kelola akun, dompet, dan preferensi keuanganmu.">
      <section className="grid gap-6 xl:grid-cols-12">
        <div className="rounded-lg border border-border bg-card xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
            <div><h2 className="text-base font-semibold">Akun & dompet</h2><p className="mt-1 text-sm text-muted-foreground">{demoAccounts.length} akun · Total {formatCurrency(totalBalance)}</p></div>
            <Button className="h-9 rounded-full px-4 text-sm"><span className="text-base leading-none">+</span> Tambah akun</Button>
          </div>
          <div className="divide-y divide-border px-5 sm:px-6">
            {demoAccounts.map((account) => (
              <div key={account.name} className="flex min-h-[76px] items-center gap-3 py-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary"><AccountIcon type={account.type} /></span>
                <div className="min-w-0 flex-1"><p className="text-sm font-medium">{account.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{account.subtitle}</p></div>
                <div className="hidden text-right sm:block"><p className="text-sm font-semibold tabular-nums">{formatCurrency(account.balance)}</p><p className="mt-1 text-xs text-muted-foreground">{accountType(account.type)}</p></div>
                <Button variant="ghost" size="icon" className="size-9 shrink-0 rounded-full text-muted-foreground" aria-label={`Opsi ${account.name}`}><MoreHorizontal className="size-[18px]" /></Button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid content-start gap-5 xl:col-span-4">
          <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Profil</h2>
            <div className="mt-5 flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-sm font-semibold">HW</span>
              <div><p className="text-sm font-medium">Hasan Waulat</p><p className="mt-1 text-xs text-muted-foreground">Akun pribadi</p></div>
            </div>
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Mata uang utama</p>
              <div className="mt-2 flex items-center justify-between text-sm font-medium"><span>Rupiah Indonesia</span><span className="text-muted-foreground">IDR · Rp</span></div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Rekonsiliasi saldo</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Cocokkan saldo akun dengan jumlah aktual yang tersedia.</p>
            <Button variant="outline" className="mt-4 h-10 w-full rounded-full bg-background">Mulai rekonsiliasi <ChevronDown className="size-4 -rotate-90" /></Button>
          </div>
        </div>
      </section>
    </FinanceShell>
  );
}