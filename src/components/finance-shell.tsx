import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CircleHelp,
  Copy,
  LayoutDashboard,
  Loader2,
  LogOut,
  Paperclip,
  Plus,
  RefreshCw,
  Settings2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AuthGate } from "@/components/auth-gate";
import { PatapariLogo } from "@/components/patapari-logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getAccountIconComponent } from "@/lib/account-icons";
import { findExpenseCategory, OTHER_CATEGORY_NAME, TRANSACTION_CATEGORIES } from "@/lib/categories";
import { getLocalTodayIso } from "@/lib/date";
import {
  useFinanceDemo,
  type DemoAccount,
  type TransactionComposerPrefill,
  type TransactionType,
} from "@/lib/finance-demo";
import { cn } from "@/lib/utils";

type Section = "dashboard" | "transactions" | "budgets" | "settings";

const navigation: {
  id: Section;
  label: string;
  to: "/" | "/transactions" | "/budgets" | "/settings";
  icon: typeof LayoutDashboard;
}[] = [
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

interface FinanceShellProps {
  active: Section;
  title: string;
  description: string;
  children: ReactNode;
}

export function FinanceShell({ active, title, description, children }: FinanceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const navigate = useNavigate();
  const {
    authRole,
    isTreasurer,
    displayIdentity,
    sessionUserId,
    isAuthLoading,
    accounts,
    transactions,
    budgets,
    addTransaction,
    composerOpen,
    composerPrefill,
    openComposer,
    closeComposer,
    errorMessage,
    isFetching,
    isLoading,
    isSavingTransaction,
    refetchWorkspace,
    signOut,
  } = useFinanceDemo();
  const customExpenseCategories = useMemo(() => budgets.map((item) => item.name), [budgets]);
  const visibleNavigation = useMemo(
    () =>
      isTreasurer
        ? navigation
        : navigation.filter((item) => item.id === "dashboard" || item.id === "budgets"),
    [isTreasurer],
  );
  const isRestrictedForMember =
    authRole === "member" && (active === "transactions" || active === "settings");

  useEffect(() => {
    if (!isAuthLoading && isRestrictedForMember) {
      void navigate({ to: "/", replace: true });
    }
  }, [isAuthLoading, isRestrictedForMember, navigate]);

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const handleCopySessionId = async () => {
    if (!sessionUserId) {
      toast.error("ID sesi belum tersedia.");
      return;
    }
    try {
      await navigator.clipboard.writeText(sessionUserId);
      toast.success("ID sesi Supabase disalin.");
    } catch {
      toast.error("Gagal menyalin ID sesi.");
    }
  };

  const handleRefreshData = async () => {
    await refetchWorkspace();
    toast.success("Data disegarkan dari Supabase.");
  };

  const handleCreateTransaction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const type = String(formData.get("type")) as TransactionType;
    const amount = Number(String(formData.get("amount")).replace(",", "."));
    const accountId = Number(formData.get("accountId"));
    const destinationRaw = formData.get("destinationAccountId");
    const destinationAccountId = destinationRaw ? Number(destinationRaw) : undefined;
    const category = String(
      formData.get("category") ?? (type === "transfer" ? "Transfer" : ""),
    ).trim();
    const date = String(formData.get("date") ?? getLocalTodayIso());
    const note = String(formData.get("note") ?? "").trim();
    const receiptName = String(formData.get("receiptName") ?? "").trim();

    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(accountId) || accountId <= 0) {
      return;
    }

    if (type !== "transfer" && !category) {
      toast.error("Tulis nama kategori terlebih dahulu.");
      return;
    }

    if (
      type === "transfer" &&
      (!destinationAccountId ||
        !Number.isFinite(destinationAccountId) ||
        destinationAccountId === accountId)
    ) {
      return;
    }

    try {
      await addTransaction({
        type,
        accountId,
        category,
        amount,
        date,
        note: note || category,
        ...(type === "transfer" && destinationAccountId ? { destinationAccountId } : {}),
        ...(receiptName ? { receiptName } : {}),
      });
      closeComposer();
    } catch {
      // Error toast is handled by the mutation; keep the sheet open so user input stays intact.
    }
  };

  if (isAuthLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span>Memeriksa akses Finance Patapari...</span>
        </div>
      </div>
    );
  }

  if (!authRole) {
    return <AuthGate />;
  }

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground md:flex-row">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-[248px]",
        )}
      >
        <div
          className={cn(
            "flex h-[76px] items-center",
            collapsed ? "justify-center px-3" : "justify-between px-6",
          )}
        >
          <Link
            to="/"
            className="flex items-center gap-2.5"
            aria-label="Finance Patapari, ke dashboard"
          >
            <PatapariLogo className="size-9" />
            {!collapsed && (
              <span className="text-[16px] font-semibold tracking-normal">Finance Patapari</span>
            )}
          </Link>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
            className="mx-auto mb-4 size-9 rounded-full text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            aria-label="Perlebar navigasi"
            title="Perlebar navigasi"
            onClick={() => setCollapsed(false)}
          >
            <ChevronsRight className="size-4" />
          </Button>
        )}

        <div className={cn("px-3", collapsed && "px-2")}>
          <p
            className={cn(
              "mb-2 px-3 text-[11px] font-medium uppercase text-sidebar-foreground/70",
              collapsed && "sr-only",
            )}
          >
            Ruang kerja
          </p>
          <nav aria-label="Navigasi utama" className="grid gap-1">
            {visibleNavigation.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  asChild
                  className={cn(
                    "h-11 justify-start rounded-md px-3 font-medium text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    collapsed && "justify-center px-0",
                    active === item.id &&
                      "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-xs hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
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
            <div className="mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/35 p-3">
              <p className="text-xs font-medium">Butuh bantuan?</p>
              <p className="mt-1 text-xs leading-5 text-sidebar-foreground/75">
                Pusat bantuan Finance Patapari selalu siap.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 h-8 w-full rounded-full border-sidebar-border bg-background/95 text-foreground hover:bg-background hover:text-foreground"
                onClick={() => setHelpOpen(true)}
              >
                <CircleHelp className="size-3.5" />
                Pusat bantuan
              </Button>
            </div>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  "h-12 w-full justify-start gap-3 rounded-md px-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                <PatapariLogo className="size-9" />
                {!collapsed && (
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-medium">
                      {isTreasurer ? "PATAPARI COST" : "User Biasa"}
                    </span>
                    <span className="block truncate text-xs text-sidebar-foreground/75">
                      {isTreasurer ? (displayIdentity ?? "Bendahara") : "Alumni PATAPARI 2019"}
                    </span>
                  </span>
                )}
                {!collapsed && <ChevronDown className="size-4 text-sidebar-foreground/75" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <p className="text-sm font-medium">
                  {isTreasurer ? "PATAPARI COST" : "User Biasa"}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {isTreasurer
                    ? (displayIdentity ?? "Bendahara")
                    : "Akses lihat Dashboard & Anggaran"}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {isTreasurer && (
                <>
                  <DropdownMenuItem onSelect={() => openComposer()}>
                    <Plus className="size-4" />
                    Tambah transaksi
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings">
                      <Settings2 className="size-4" />
                      Pengaturan akun
                    </Link>
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem onSelect={() => void handleRefreshData()}>
                <RefreshCw className="size-4" />
                Segarkan data
              </DropdownMenuItem>
              {isTreasurer && (
                <DropdownMenuItem onSelect={() => void handleCopySessionId()}>
                  <Copy className="size-4" />
                  Salin ID sesi
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void signOut()}>
                <LogOut className="size-4" />
                {isTreasurer ? "Keluar akun" : "Ganti akses masuk"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pt-[66px] pb-20 md:pt-0 md:pb-0">
        <header className="fixed inset-x-0 top-0 z-30 flex h-[66px] items-center justify-between border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground sm:px-6 md:static md:inset-auto lg:px-10">
          <div className="flex items-center gap-3 md:hidden">
            <PatapariLogo className="size-9" />
            <span className="text-[15px] font-semibold">Finance Patapari</span>
          </div>
          <div className="hidden items-center gap-2 text-sm text-sidebar-foreground/80 md:flex">
            <CalendarDays className="size-4" />
            <span className="capitalize">{todayLabel}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isTreasurer && (
              <Button
                variant="outline"
                className="h-9 rounded-full border-sidebar-border bg-background/95 px-3 text-xs text-foreground hover:bg-background hover:text-foreground sm:text-sm"
                onClick={() => openComposer()}
              >
                <Plus className="size-4" />
                <span className="hidden sm:inline">Transaksi baru</span>
                <span className="sm:hidden">Tambah</span>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
              aria-label="Bantuan"
              title="Pusat bantuan & status sinkronisasi"
              onClick={() => setHelpOpen(true)}
            >
              <CircleHelp className="size-[18px]" />
            </Button>
          </div>
        </header>

        <main className="m-4 flex min-w-0 flex-1 flex-col md:m-8">
          <div className="mb-3 flex w-full min-w-0 flex-wrap items-end justify-between gap-4 md:mb-8">
            <div>
              <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                Keuangan Alumni PATAPARI 2019
              </p>
              <h1 className="text-[28px] font-semibold leading-tight sm:text-[32px]">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </div>
            <p className="hidden text-sm capitalize text-muted-foreground md:block">{todayLabel}</p>
          </div>
          {errorMessage && (
            <Alert variant="destructive" className="mb-3 w-full md:mb-8">
              <AlertCircle className="size-4" />
              <AlertTitle>Koneksi Supabase memerlukan setup</AlertTitle>
              <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <span>{errorMessage}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full bg-background px-3 text-xs text-foreground"
                  disabled={isFetching}
                  onClick={() => void refetchWorkspace()}
                >
                  <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
                  Muat ulang
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {isRestrictedForMember ? (
            <section className="finance-card flex w-full min-w-0 flex-1 flex-col items-center justify-center p-6 text-center">
              <h2 className="text-base font-semibold">Akses Terbatas</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Menu ini hanya dapat diakses oleh Bendahara. Akun User Biasa hanya memiliki akses ke
                Dashboard dan Anggaran.
              </p>
              <Button asChild className="mt-4 h-10 rounded-full px-5 text-sm">
                <Link to="/">Kembali ke Dashboard</Link>
              </Button>
            </section>
          ) : (
            children
          )}
        </main>
      </div>

      <nav
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 grid border-t border-border bg-background/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur md:hidden",
          visibleNavigation.length === 2 ? "grid-cols-2" : "grid-cols-4",
        )}
        aria-label="Navigasi bawah"
      >
        {visibleNavigation.map((item) => {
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

      {isTreasurer && (
        <>
          <Button
            size="icon"
            className="fixed bottom-[calc(78px+env(safe-area-inset-bottom))] right-4 z-40 size-14 rounded-full shadow-lg md:hidden"
            aria-label="Tambah transaksi"
            onClick={() => openComposer()}
          >
            <Plus className="size-6" />
          </Button>

          <Sheet
            open={composerOpen}
            onOpenChange={(open) => (open ? openComposer() : closeComposer())}
          >
            <SheetContent
              side="bottom"
              className="max-h-[92dvh] overflow-x-hidden overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[calc(100%-2rem)] sm:max-w-[640px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7"
            >
              <TransactionComposer
                accounts={accounts}
                customExpenseCategories={customExpenseCategories}
                isOpen={composerOpen}
                prefill={composerPrefill}
                isLoading={isLoading}
                isSaving={isSavingTransaction}
                onClose={closeComposer}
                onSubmit={handleCreateTransaction}
              />
            </SheetContent>
          </Sheet>
        </>
      )}

      <Sheet open={helpOpen} onOpenChange={setHelpOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[92dvh] overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-full sm:max-w-[500px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7"
        >
          <SheetHeader className="mb-5 pr-7 text-left">
            <SheetTitle className="text-xl">Pusat Bantuan & Sinkronisasi</SheetTitle>
            <SheetDescription>
              Informasi koneksi Supabase dan panduan singkat Finance Patapari.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-4">
            <div className="rounded-lg border border-border bg-secondary/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Status database</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-income">
                  <CheckCircle2 className="size-3.5" />
                  {errorMessage
                    ? "Perlu perhatian"
                    : isTreasurer
                      ? "Terhubung sebagai Bendahara"
                      : "Mode Lihat (User Biasa)"}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Akun tersimpan</p>
                  <p className="mt-1 text-sm font-semibold">{accounts.length} akun</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Transaksi tersimpan</p>
                  <p className="mt-1 text-sm font-semibold">{transactions.length} transaksi</p>
                </div>
              </div>
              {isTreasurer && sessionUserId && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <span className="truncate text-muted-foreground">ID Sesi: {sessionUserId}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 shrink-0 rounded-full px-2 text-xs"
                    onClick={() => void handleCopySessionId()}
                  >
                    <Copy className="size-3" /> Salin
                  </Button>
                </div>
              )}
            </div>

            {isTreasurer ? (
              <div className="grid gap-2.5 text-sm">
                <div className="rounded-md border border-border p-3">
                  <p className="font-medium">Catat transaksi</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Gunakan tombol Transaksi baru untuk mencatat pemasukan, pengeluaran, atau
                    transfer antar dompet. Saldo akun otomatis disesuaikan di Supabase.
                  </p>
                </div>
                <div className="rounded-md border border-border p-3">
                  <p className="font-medium">Kelola anggaran & rekonsiliasi</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Di halaman Anggaran Anda dapat menambah atau mengubah batas tiap kategori. Di
                    halaman Pengaturan Anda bisa menambah, mengedit, atau merekonsiliasi saldo akun.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-border p-3 text-sm">
                <p className="font-medium">Akses User Biasa</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Anda masuk dalam mode hanya-lihat untuk memantau ringkasan kas pada menu Dashboard
                  dan realisasi pengeluaran pada menu Anggaran.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="h-10 flex-1 rounded-full bg-background text-sm"
                disabled={isFetching}
                onClick={() => void handleRefreshData()}
              >
                <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
                Segarkan data
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-full bg-background px-4 text-sm"
                onClick={() => {
                  setHelpOpen(false);
                  void signOut();
                }}
              >
                <LogOut className="size-4" />
                {isTreasurer ? "Keluar" : "Ganti akses"}
              </Button>
              <Button
                type="button"
                className="h-10 flex-1 rounded-full text-sm"
                onClick={() => setHelpOpen(false)}
              >
                Tutup
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function TransactionComposer({
  accounts,
  customExpenseCategories,
  isOpen,
  prefill,
  isLoading,
  isSaving,
  onClose,
  onSubmit,
}: {
  accounts: DemoAccount[];
  customExpenseCategories: string[];
  isOpen: boolean;
  prefill: TransactionComposerPrefill | null;
  isLoading: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void> | void;
}) {
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState(
    TRANSACTION_CATEGORIES.expense[0] ?? "Perlengkapan & Seragam",
  );
  const [customCategory, setCustomCategory] = useState("");
  const [amountValue, setAmountValue] = useState("");
  const [noteValue, setNoteValue] = useState("");
  const [dateValue, setDateValue] = useState(getLocalTodayIso());
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState<number | null>(null);
  const [receiptName, setReceiptName] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const nextType = prefill?.type ?? "expense";
    const baseExpenseCategories = TRANSACTION_CATEGORIES.expense.filter(
      (item) => item !== OTHER_CATEGORY_NAME,
    );
    const expenseOptions = Array.from(
      new Set([
        ...baseExpenseCategories,
        ...customExpenseCategories.filter((item) => item !== OTHER_CATEGORY_NAME),
        OTHER_CATEGORY_NAME,
      ]),
    );
    const availableForType =
      nextType === "expense"
        ? expenseOptions
        : (TRANSACTION_CATEGORIES[nextType] ?? [OTHER_CATEGORY_NAME]);
    const prefillCategory = prefill?.category?.trim();

    setType(nextType);
    if (prefillCategory && nextType !== "transfer") {
      if (prefillCategory !== OTHER_CATEGORY_NAME && availableForType.includes(prefillCategory)) {
        setCategory(prefillCategory);
        setCustomCategory("");
      } else {
        setCategory(OTHER_CATEGORY_NAME);
        setCustomCategory(prefillCategory === OTHER_CATEGORY_NAME ? "" : prefillCategory);
      }
    } else {
      setCategory(availableForType[0] ?? OTHER_CATEGORY_NAME);
      setCustomCategory("");
    }

    setAmountValue(prefill?.amount ? String(prefill.amount) : "");
    setNoteValue(prefill?.note ?? "");
    setDateValue(getLocalTodayIso());
    setSelectedAccountId(prefill?.accountId ?? null);
    setSelectedDestinationId(prefill?.destinationAccountId ?? null);
    setReceiptName("");
  }, [customExpenseCategories, isOpen, prefill]);

  const expenseCategoryOptions = Array.from(
    new Set([
      ...TRANSACTION_CATEGORIES.expense.filter((item) => item !== OTHER_CATEGORY_NAME),
      ...customExpenseCategories.filter((item) => item !== OTHER_CATEGORY_NAME),
      OTHER_CATEGORY_NAME,
    ]),
  );
  const visibleCategories =
    type === "expense" ? expenseCategoryOptions : (TRANSACTION_CATEGORIES[type] ?? []);
  const isOtherSelected = type !== "transfer" && category === OTHER_CATEGORY_NAME;
  const submittedCategory = isOtherSelected ? customCategory.trim() : category;
  const selectedCategoryInfo = type === "expense" ? findExpenseCategory(category) : undefined;

  const activeAccountId =
    selectedAccountId !== null && accounts.some((item) => item.id === selectedAccountId)
      ? selectedAccountId
      : (accounts[0]?.id ?? null);

  const destinationCandidates = accounts.filter((item) => item.id !== activeAccountId);
  const activeDestinationId =
    selectedDestinationId !== null &&
    destinationCandidates.some((item) => item.id === selectedDestinationId)
      ? selectedDestinationId
      : (destinationCandidates[0]?.id ?? null);

  const changeType = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(TRANSACTION_CATEGORIES[nextType]?.[0] ?? OTHER_CATEGORY_NAME);
    setCustomCategory("");
  };

  const canSubmit =
    !isLoading &&
    !isSaving &&
    activeAccountId !== null &&
    (type === "transfer" || submittedCategory.length > 0) &&
    (type !== "transfer" || activeDestinationId !== null);

  return (
    <>
      <SheetHeader className="mb-6 pr-7 text-left">
        <SheetTitle className="text-xl">Transaksi baru</SheetTitle>
        <SheetDescription>Catat mutasi keuangan langsung ke database Supabase.</SheetDescription>
      </SheetHeader>
      <form onSubmit={onSubmit} className="grid min-w-0 gap-5">
        <input type="hidden" name="type" value={type} />
        <div className="grid grid-cols-3 rounded-full bg-secondary p-1">
          {(["expense", "income", "transfer"] as TransactionType[]).map((item) => (
            <Button
              key={item}
              type="button"
              variant="ghost"
              className={cn(
                "h-9 rounded-full px-2 text-xs",
                type === item && "bg-background text-foreground shadow-sm hover:bg-background",
              )}
              aria-pressed={type === item}
              onClick={() => changeType(item)}
            >
              {typeLabels[item]}
            </Button>
          ))}
        </div>

        <div>
          <label
            htmlFor="transaction-amount"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Nominal
          </label>
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <span className="text-xl text-muted-foreground">Rp</span>
            <Input
              id="transaction-amount"
              name="amount"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              autoFocus
              placeholder="0"
              value={amountValue}
              onChange={(event) => setAmountValue(event.target.value)}
              className="h-12 border-0 px-0 text-[30px] font-semibold shadow-none focus-visible:ring-0"
              required
            />
          </div>
        </div>

        <div className="min-w-0">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            {type === "transfer" ? "Akun sumber" : "Akun"}
          </p>
          <input type="hidden" name="accountId" value={activeAccountId ?? ""} />
          {accounts.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {accounts.map((item) => {
                const Icon = getAccountIconComponent(item.type);
                return (
                  <Button
                    key={item.id}
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-10 shrink-0 rounded-full bg-background px-3 text-xs",
                      activeAccountId === item.id && "border-primary bg-secondary text-foreground",
                    )}
                    aria-pressed={activeAccountId === item.id}
                    onClick={() => setSelectedAccountId(item.id)}
                  >
                    <Icon className="size-3.5" />
                    {item.name}
                  </Button>
                );
              })}
            </div>
          ) : isLoading ? (
            <p className="text-xs text-muted-foreground">Memuat daftar akun...</p>
          ) : (
            <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
              <p>
                Belum ada akun atau dompet. Tambahkan akun terlebih dahulu sebelum mencatat
                transaksi.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                asChild
                className="mt-2.5 h-8 rounded-full bg-background px-3 text-xs text-foreground"
              >
                <Link to="/settings" onClick={onClose}>
                  Buat akun di Pengaturan
                </Link>
              </Button>
            </div>
          )}
        </div>

        {type === "transfer" && (
          <div className="min-w-0">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Akun tujuan</p>
            <input type="hidden" name="destinationAccountId" value={activeDestinationId ?? ""} />
            {destinationCandidates.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {destinationCandidates.map((item) => {
                  const Icon = getAccountIconComponent(item.type);
                  return (
                    <Button
                      key={item.id}
                      type="button"
                      variant="outline"
                      className={cn(
                        "h-10 shrink-0 rounded-full bg-background px-3 text-xs",
                        activeDestinationId === item.id &&
                          "border-primary bg-secondary text-foreground",
                      )}
                      aria-pressed={activeDestinationId === item.id}
                      onClick={() => setSelectedDestinationId(item.id)}
                    >
                      <Icon className="size-3.5" />
                      {item.name}
                    </Button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Tambahkan minimal 2 akun di Pengaturan untuk melakukan transfer.
              </p>
            )}
          </div>
        )}

        {type !== "transfer" && (
          <div className="min-w-0">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Kategori</p>
            <input type="hidden" name="category" value={submittedCategory} />
            <div className="flex flex-wrap gap-2">
              {visibleCategories.map((item) => (
                <Button
                  key={item}
                  type="button"
                  variant="outline"
                  className={cn(
                    "h-9 shrink-0 rounded-full bg-background px-3 text-xs",
                    category === item && "border-primary bg-secondary text-foreground",
                  )}
                  aria-pressed={category === item}
                  onClick={() => {
                    setCategory(item);
                    if (item !== OTHER_CATEGORY_NAME) {
                      setCustomCategory("");
                    }
                  }}
                >
                  {item}
                </Button>
              ))}
            </div>
            {isOtherSelected ? (
              <div className="mt-3">
                <label
                  htmlFor="transaction-custom-category"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Nama kategori (manual)
                </label>
                <Input
                  id="transaction-custom-category"
                  value={customCategory}
                  onChange={(event) => setCustomCategory(event.target.value)}
                  placeholder={
                    type === "income"
                      ? "Contoh: Saldo Awal, Sumbangan Laga..."
                      : "Contoh: Sewa Lapangan, Perbaikan Jaring..."
                  }
                  className="h-10 text-sm"
                  required
                />
              </div>
            ) : (
              selectedCategoryInfo && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Cakupan: {selectedCategoryInfo.description}
                </p>
              )
            )}
          </div>
        )}

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="transaction-date"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Tanggal
            </label>
            <Input
              id="transaction-date"
              name="date"
              type="date"
              value={dateValue}
              onChange={(event) => setDateValue(event.target.value)}
              className="h-11 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="transaction-note"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Catatan
            </label>
            <Input
              id="transaction-note"
              name="note"
              placeholder="Opsional"
              value={noteValue}
              onChange={(event) => setNoteValue(event.target.value)}
              className="h-11 text-sm"
            />
          </div>
        </div>

        <input type="hidden" name="receiptName" value={receiptName} />
        <div className="flex min-w-0 items-center gap-2">
          <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary">
            <Paperclip className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{receiptName || "Lampirkan foto struk"}</span>
            <span className="hidden shrink-0 text-xs sm:inline">JPG, PNG, WebP</span>
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setReceiptName(event.currentTarget.files?.[0]?.name ?? "")}
            />
          </label>
          {receiptName && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 rounded-md text-muted-foreground"
              aria-label="Hapus lampiran"
              onClick={() => setReceiptName("")}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>

        <Button
          type="submit"
          disabled={!canSubmit}
          className="h-12 w-full rounded-full text-sm font-medium"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Menyimpan transaksi...
            </>
          ) : (
            <>
              Simpan transaksi
              {type === "income" ? (
                <ArrowDownLeft className="size-4" />
              ) : type === "expense" ? (
                <ArrowUpRight className="size-4" />
              ) : (
                <ArrowLeftRight className="size-4" />
              )}
            </>
          )}
        </Button>
      </form>
    </>
  );
}
