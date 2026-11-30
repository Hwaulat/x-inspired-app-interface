import { useState, type ReactNode, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  Paperclip,
  Plus,
  Settings2,
  Smartphone,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { demoAccounts, useFinanceDemo, type TransactionType } from "@/lib/finance-demo";
import { cn } from "@/lib/utils";

type Section = "dashboard" | "transactions" | "budgets" | "settings";

const navigation: { id: Section; label: string; to: "/" | "/transactions" | "/budgets" | "/settings"; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", to: "/", icon: LayoutDashboard },
  { id: "transactions", label: "Transaksi", to: "/transactions", icon: ArrowLeftRight },
  { id: "budgets", label: "Anggaran", to: "/budgets", icon: ChartNoAxesCombined },
  { id: "settings", label: "Pengaturan", to: "/settings", icon: Settings2 },
];

const typeLabels: Record<TransactionType, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  transfer: "Transfer",
};

const categories: Record<TransactionType, string[]> = {
  expense: ["Makanan & Minuman", "Transportasi", "Belanja", "Tagihan", "Lainnya"],
  income: ["Gaji", "Freelance", "Bonus", "Lainnya"],
  transfer: ["Transfer"],
};

interface FinanceShellProps {
  active: Section;
  title: string;
  description: string;
  children: ReactNode;
}

export function FinanceShell({ active, title, description, children }: FinanceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { addTransaction } = useFinanceDemo();
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const handleCreateTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const type = String(formData.get("type")) as TransactionType;
    const amount = Number(String(formData.get("amount")).replace(",", "."));
    const account = String(formData.get("account") ?? "BCA");
    const category = String(formData.get("category") ?? "Lainnya");
    const date = String(formData.get("date") ?? "2026-11-30");
    const note = String(formData.get("note") ?? "").trim();
    const destination = String(formData.get("destination") ?? "GoPay");

    if (!Number.isFinite(amount) || amount <= 0) return;

    addTransaction({
      type,
      account,
      category,
      amount,
      date,
      note: note || category,
      ...(type === "transfer" ? { destination } : {}),
    });
    setSheetOpen(false);
  };

  return (
    <div className="min-h-dvh bg-background text-foreground md:flex">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-background transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-[248px]",
        )}
      >
        <div className={cn("flex h-[76px] items-center", collapsed ? "justify-center px-3" : "justify-between px-6")}>
          <Link to="/" className="flex items-center gap-2.5" aria-label="Finance Patapari, ke dashboard">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <ArrowLeftRight className="size-[17px]" strokeWidth={2.2} />
            </span>
            {!collapsed && <span className="text-[16px] font-semibold tracking-normal">Finance Patapari</span>}
          </Link>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full text-muted-foreground"
              aria-label="Ciutkan navigasi"
              title="Ciutkan navigasi"
              onClick={() => setCollapsed(true)}
            >
              <ChevronsLeft className="size-4" />
            </Button>
          )}
        </div>

        {collapsed && (
          <Button
            variant="ghost"
            size="icon"
            className="mx-auto mb-4 size-9 rounded-full"
            aria-label="Perlebar navigasi"
            title="Perlebar navigasi"
            onClick={() => setCollapsed(false)}
          >
            <ChevronsRight className="size-4" />
          </Button>
        )}

        <div className={cn("px-3", collapsed && "px-2")}>
          <p className={cn("mb-2 px-3 text-[11px] font-medium uppercase text-muted-foreground", collapsed && "sr-only")}>
            Ruang kerja
          </p>
          <nav aria-label="Navigasi utama" className="grid gap-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  asChild
                  className={cn(
                    "h-11 justify-start rounded-md px-3 font-medium text-muted-foreground hover:text-foreground",
                    collapsed && "justify-center px-0",
                    active === item.id && "bg-secondary text-foreground hover:bg-secondary",
                  )}
                  title={collapsed ? item.label : undefined}
                  aria-current={active === item.id ? "page" : undefined}
                >
                  <Link to={item.to}>
                    <Icon className="size-[18px]" strokeWidth={1.8} />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-3">
          {!collapsed && (
            <div className="mb-3 rounded-md border border-border p-3">
              <p className="text-xs font-medium">Butuh bantuan?</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Pusat bantuan Finance Patapari selalu siap.</p>
              <Button variant="outline" size="sm" className="mt-3 h-8 w-full rounded-full bg-background">
                <CircleHelp className="size-3.5" />
                Pusat bantuan
              </Button>
            </div>
          )}
          <Button
            variant="ghost"
            className={cn("h-12 w-full justify-start gap-3 rounded-md px-2", collapsed && "justify-center px-0")}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold">HW</span>
            {!collapsed && (
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm font-medium">Hasan Waulat</span>
                <span className="block truncate text-xs text-muted-foreground">Akun pribadi</span>
              </span>
            )}
            {!collapsed && <ChevronDown className="size-4 text-muted-foreground" />}
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-[66px] items-center justify-between border-b border-border px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 md:hidden">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <ArrowLeftRight className="size-4" />
            </span>
            <span className="text-[15px] font-semibold">Finance Patapari</span>
          </div>
          <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
            <CalendarDays className="size-4" />
            <span className="capitalize">{todayLabel}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="outline"
              className="h-9 rounded-full border-border bg-background px-3 text-xs sm:text-sm"
              onClick={() => setSheetOpen(true)}
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Transaksi baru</span>
              <span className="sm:hidden">Tambah</span>
            </Button>
            <Button variant="ghost" size="icon" className="size-9 rounded-full text-muted-foreground" aria-label="Bantuan">
              <CircleHelp className="size-[18px]" />
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-7 sm:px-6 md:pb-10 lg:px-10 lg:pt-9">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">Keuangan pribadi</p>
              <h1 className="text-[28px] font-semibold leading-tight sm:text-[32px]">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </div>
            <p className="hidden text-sm capitalize text-muted-foreground md:block">{todayLabel}</p>
          </div>
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-background/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur md:hidden" aria-label="Navigasi bawah">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <Button
              key={item.id}
              variant="ghost"
              asChild
              className={cn(
                "h-[58px] flex-col gap-1 rounded-none px-1 text-[10px] font-medium text-muted-foreground hover:text-foreground",
                active === item.id && "text-foreground",
              )}
              aria-current={active === item.id ? "page" : undefined}
            >
              <Link to={item.to}>
                <Icon className={cn("size-[18px]", active === item.id && "stroke-[2.4]")} />
                <span>{item.label}</span>
              </Link>
            </Button>
          );
        })}
      </nav>

      <Button
        size="icon"
        className="fixed bottom-[calc(78px+env(safe-area-inset-bottom))] right-4 z-40 size-14 rounded-full shadow-lg md:hidden"
        aria-label="Tambah transaksi"
        onClick={() => setSheetOpen(true)}
      >
        <Plus className="size-6" />
      </Button>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-full sm:max-w-[520px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7">
          <TransactionComposer onSubmit={handleCreateTransaction} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

function TransactionComposer({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState("Makanan & Minuman");
  const [account, setAccount] = useState("BCA");
  const [destination, setDestination] = useState("GoPay");
  const [receiptName, setReceiptName] = useState("");

  const changeType = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(categories[nextType]?.[0] ?? "Lainnya");
  };

  const accountIcon = (name: string) => {
    const accountInfo = demoAccounts.find((item) => item.name === name);
    if (accountInfo?.type === "cash") return Banknote;
    if (accountInfo?.type === "ewallet") return Smartphone;
    if (accountInfo?.type === "credit_card") return CreditCard;
    return Wallet;
  };

  return (
    <>
      <SheetHeader className="mb-6 pr-7 text-left">
        <SheetTitle className="text-xl">Transaksi baru</SheetTitle>
        <SheetDescription>Catat mutasi keuangan dengan cepat.</SheetDescription>
      </SheetHeader>
      <form onSubmit={onSubmit} className="grid gap-5">
        <input type="hidden" name="type" value={type} />
        <div className="grid grid-cols-3 rounded-full bg-secondary p-1">
          {(["expense", "income", "transfer"] as TransactionType[]).map((item) => (
            <Button
              key={item}
              type="button"
              variant="ghost"
              className={cn("h-9 rounded-full px-2 text-xs", type === item && "bg-background text-foreground shadow-sm hover:bg-background")}
              aria-pressed={type === item}
              onClick={() => changeType(item)}
            >
              {typeLabels[item]}
            </Button>
          ))}
        </div>

        <div>
          <label htmlFor="transaction-amount" className="mb-2 block text-xs font-medium text-muted-foreground">Nominal</label>
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <span className="text-xl text-muted-foreground">Rp</span>
            <Input id="transaction-amount" name="amount" type="number" min="1" step="1" inputMode="numeric" autoFocus placeholder="0" className="h-12 border-0 px-0 text-[30px] font-semibold shadow-none focus-visible:ring-0" required />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">{type === "transfer" ? "Akun sumber" : "Akun"}</p>
          <input type="hidden" name="account" value={account} />
          <div className="finance-scrollbar flex gap-2 overflow-x-auto pb-1">
            {demoAccounts.map((item) => {
              const Icon = accountIcon(item.name);
              return (
                <Button
                  key={item.name}
                  type="button"
                  variant="outline"
                  className={cn("h-10 shrink-0 rounded-full bg-background px-3 text-xs", account === item.name && "border-primary bg-secondary text-foreground")}
                  aria-pressed={account === item.name}
                  onClick={() => setAccount(item.name)}
                >
                  <Icon className="size-3.5" />
                  {item.name}
                </Button>
              );
            })}
          </div>
        </div>

        {type === "transfer" && (
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Akun tujuan</p>
            <input type="hidden" name="destination" value={destination} />
            <div className="finance-scrollbar flex gap-2 overflow-x-auto pb-1">
              {demoAccounts.filter((item) => item.name !== account).map((item) => (
                <Button
                  key={item.name}
                  type="button"
                  variant="outline"
                  className={cn("h-10 shrink-0 rounded-full bg-background px-3 text-xs", destination === item.name && "border-primary bg-secondary text-foreground")}
                  aria-pressed={destination === item.name}
                  onClick={() => setDestination(item.name)}
                >
                  {item.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        {type !== "transfer" && (
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Kategori</p>
            <input type="hidden" name="category" value={category} />
            <div className="finance-scrollbar flex gap-2 overflow-x-auto pb-1">
              {categories[type]?.map((item) => (
                <Button
                  key={item}
                  type="button"
                  variant="outline"
                  className={cn("h-9 shrink-0 rounded-full bg-background px-3 text-xs", category === item && "border-primary bg-secondary text-foreground")}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="transaction-date" className="mb-2 block text-xs font-medium text-muted-foreground">Tanggal</label>
            <Input id="transaction-date" name="date" type="date" defaultValue="2026-11-30" className="h-11 text-sm" />
          </div>
          <div>
            <label htmlFor="transaction-note" className="mb-2 block text-xs font-medium text-muted-foreground">Catatan</label>
            <Input id="transaction-note" name="note" placeholder="Opsional" className="h-11 text-sm" />
          </div>
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary">
          <Paperclip className="size-4" />
          <span className="min-w-0 flex-1 truncate">{receiptName || "Lampirkan foto struk"}</span>
          <span className="text-xs">JPG, PNG, WebP</span>
          <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setReceiptName(event.currentTarget.files?.[0]?.name ?? "")} />
        </label>

        <Button type="submit" className="h-12 w-full rounded-full text-sm font-medium">
          Simpan transaksi
          {type === "income" ? <ArrowDownLeft className="size-4" /> : type === "expense" ? <ArrowUpRight className="size-4" /> : <ArrowLeftRight className="size-4" />}
        </Button>
      </form>
    </>
  );
}