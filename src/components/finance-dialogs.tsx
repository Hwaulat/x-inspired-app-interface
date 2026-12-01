import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CircleArrowDown,
  CreditCard,
  Loader2,
  Repeat,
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
import { getAccountIconComponent } from "@/lib/account-icons";
import { EXPENSE_CATEGORIES, findExpenseCategory, OTHER_CATEGORY_NAME } from "@/lib/categories";
import {
  formatCurrency,
  useFinanceDemo,
  type AccountType,
  type DemoAccount,
  type DemoTransaction,
  type FinanceBudget,
  type TransactionType,
} from "@/lib/finance-demo";
import { cn } from "@/lib/utils";

const typeLabels: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

const accountTypeOptions: { value: AccountType; label: string }[] = [
  { value: "bank", label: "Rekening bank" },
  { value: "ewallet", label: "Dompet digital" },
  { value: "cash", label: "Tunai" },
  { value: "credit_card", label: "Kartu kredit" },
];

const budgetIconOptions = [
  { id: "shopping", label: "Perlengkapan", Icon: Wallet },
  { id: "bills", label: "Administrasi", Icon: CreditCard },
  { id: "food", label: "Konsumsi", Icon: ArrowDownRight },
  { id: "health", label: "Honorarium", Icon: CircleArrowDown },
  { id: "transport", label: "Operasional", Icon: ArrowLeftRight },
];

const budgetColorOptions = [
  { id: "bg-chart-1", label: "Hijau" },
  { id: "bg-chart-4", label: "Biru" },
  { id: "bg-chart-3", label: "Kuning" },
  { id: "bg-chart-5", label: "Ungu" },
  { id: "bg-chart-2", label: "Merah" },
];

function formatLongDate(value: string) {
  if (!value) return "-";
  const normalized = value.includes("T") ? value : `${value}T12:00:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export function TransactionDetailSheet({
  transaction,
  onClose,
}: {
  transaction: DemoTransaction | null;
  onClose: () => void;
}) {
  const { openComposer, isTreasurer } = useFinanceDemo();

  const handleRepeat = () => {
    if (!transaction) return;
    onClose();
    openComposer({
      type: transaction.type,
      accountId: transaction.accountId,
      ...(transaction.destinationAccountId !== undefined
        ? { destinationAccountId: transaction.destinationAccountId }
        : {}),
      category: transaction.category,
      amount: transaction.amount,
      note: transaction.note,
    });
  };

  const amountClass =
    transaction?.type === "income"
      ? "text-income"
      : transaction?.type === "expense"
        ? "text-expense"
        : "text-foreground";
  const prefix = transaction?.type === "income" ? "+" : transaction?.type === "expense" ? "−" : "";

  return (
    <Sheet open={transaction !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-full sm:max-w-[460px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7"
      >
        {transaction && (
          <>
            <SheetHeader className="mb-5 pr-7 text-left">
              <SheetTitle className="text-xl">Detail transaksi</SheetTitle>
              <SheetDescription>Tercatat permanen di database Supabase.</SheetDescription>
            </SheetHeader>
            <div className="grid gap-4">
              <div className="rounded-lg border border-border bg-secondary/40 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    {transaction.type === "income" ? (
                      <ArrowDownLeft className="size-3.5 text-income" />
                    ) : transaction.type === "expense" ? (
                      <ArrowUpRight className="size-3.5 text-expense" />
                    ) : (
                      <ArrowLeftRight className="size-3.5 text-transfer" />
                    )}
                    {typeLabels[transaction.type]}
                  </span>
                  <span className="text-xs text-muted-foreground">ID #{transaction.id}</span>
                </div>
                <p className={cn("mt-3 text-2xl font-semibold tabular-nums", amountClass)}>
                  {prefix}
                  {formatCurrency(transaction.amount)}
                </p>
                <p className="mt-1 text-sm font-medium">{transaction.note}</p>
              </div>

              <div className="divide-y divide-border rounded-lg border border-border px-4 text-sm">
                <DetailRow label="Kategori" value={transaction.category} />
                <DetailRow
                  label="Akun"
                  value={
                    transaction.type === "transfer" && transaction.destination
                      ? `${transaction.account} → ${transaction.destination}`
                      : transaction.account
                  }
                />
                <DetailRow label="Tanggal" value={formatLongDate(transaction.date)} />
                {transaction.receiptName && (
                  <DetailRow label="Lampiran struk" value={transaction.receiptName} />
                )}
              </div>

              <div className="flex gap-2 pt-1">
                {isTreasurer && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 flex-1 rounded-full bg-background text-sm"
                    onClick={handleRepeat}
                  >
                    <Repeat className="size-4" />
                    Catat serupa
                  </Button>
                )}
                <Button
                  type="button"
                  className="h-11 flex-1 rounded-full text-sm"
                  onClick={onClose}
                >
                  Tutup
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-right font-medium capitalize">{value}</span>
    </div>
  );
}

export function BudgetFormSheet({
  open,
  editingBudget,
  existingNames,
  onOpenChange,
}: {
  open: boolean;
  editingBudget: FinanceBudget | null;
  existingNames: string[];
  onOpenChange: (open: boolean) => void;
}) {
  const { addBudget, updateBudget, isSavingBudget } = useFinanceDemo();
  const [name, setName] = useState("");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [limitAmount, setLimitAmount] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [icon, setIcon] = useState("food");
  const [color, setColor] = useState("bg-chart-1");

  const isEditing = editingBudget !== null;
  const availableSuggestions = EXPENSE_CATEGORIES.filter(
    (item) => !existingNames.includes(item.name),
  );

  useEffect(() => {
    if (!open) return;
    if (editingBudget) {
      setIsCustomCategory(false);
      setName(editingBudget.name);
      setLimitAmount(String(editingBudget.limit));
      setSubtitle(editingBudget.subtitle);
      setIcon(editingBudget.icon || "food");
      setColor(editingBudget.color || "bg-chart-1");
    } else {
      const firstAvailable = EXPENSE_CATEGORIES.find((item) => !existingNames.includes(item.name));
      setIsCustomCategory(!firstAvailable);
      setName(firstAvailable?.name ?? "");
      setLimitAmount("");
      setSubtitle(firstAvailable?.description ?? "");
      setIcon(firstAvailable?.icon ?? "shopping");
      setColor(firstAvailable?.color ?? "bg-chart-3");
    }
  }, [editingBudget, existingNames, open]);

  const handleSelectSuggestedCategory = (categoryName: string) => {
    const matched = findExpenseCategory(categoryName);
    setIsCustomCategory(false);
    setName(categoryName);
    if (matched) {
      setSubtitle(matched.description);
      setIcon(matched.icon);
      setColor(matched.color);
    }
  };

  const handleSelectOtherCategory = () => {
    setIsCustomCategory(true);
    setName("");
    setSubtitle("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericLimit = Number(limitAmount.replace(",", "."));
    const trimmedName = name.trim();
    const trimmedSubtitle = subtitle.trim() || `Batas pengeluaran ${trimmedName}`;

    if (!Number.isFinite(numericLimit) || numericLimit <= 0) return;

    try {
      if (editingBudget) {
        await updateBudget({
          id: editingBudget.id,
          limitAmount: numericLimit,
          subtitle: trimmedSubtitle,
          icon,
          color,
        });
      } else {
        if (!trimmedName) return;
        await addBudget({
          name: trimmedName,
          subtitle: trimmedSubtitle,
          limitAmount: numericLimit,
          icon,
          color,
        });
      }
      onOpenChange(false);
    } catch {
      // Error toast is handled by mutation.
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-x-hidden overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[calc(100%-2rem)] sm:max-w-[540px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7"
      >
        <SheetHeader className="mb-5 pr-7 text-left">
          <SheetTitle className="text-xl">
            {isEditing ? "Edit anggaran kategori" : "Tambah anggaran kategori"}
          </SheetTitle>
          <SheetDescription>
            {isEditing
              ? `Sesuaikan batas pengeluaran untuk ${editingBudget.name}.`
              : "Tentukan batas pengeluaran untuk kategori baru."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <div>
            <label
              htmlFor="budget-name"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Kategori
            </label>
            {!isEditing && (
              <div className="mb-2.5 flex flex-wrap gap-2">
                {availableSuggestions.map((item) => (
                  <Button
                    key={item.name}
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-8 shrink-0 rounded-full bg-background px-3 text-xs",
                      !isCustomCategory &&
                        name === item.name &&
                        "border-primary bg-secondary text-foreground",
                    )}
                    onClick={() => handleSelectSuggestedCategory(item.name)}
                  >
                    {item.name}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    "h-8 shrink-0 rounded-full bg-background px-3 text-xs",
                    isCustomCategory && "border-primary bg-secondary text-foreground",
                  )}
                  aria-pressed={isCustomCategory}
                  onClick={handleSelectOtherCategory}
                >
                  {OTHER_CATEGORY_NAME}
                </Button>
              </div>
            )}
            {(isEditing || isCustomCategory) && (
              <Input
                id="budget-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Tulis nama kategori anggaran..."
                disabled={isEditing}
                className="h-11 text-sm"
                required
              />
            )}
          </div>

          <div>
            <label
              htmlFor="budget-limit"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Batas anggaran
            </label>
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <span className="text-base text-muted-foreground">Rp</span>
              <Input
                id="budget-limit"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder="0"
                value={limitAmount}
                onChange={(event) => setLimitAmount(event.target.value)}
                className="h-11 border-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="budget-subtitle"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Keterangan
            </label>
            <Input
              id="budget-subtitle"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="Contoh: Bioskop, streaming, dan hobi"
              className="h-11 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Ikon</p>
              <div className="flex flex-wrap gap-1.5">
                {budgetIconOptions.map((option) => {
                  const Icon = option.Icon;
                  return (
                    <Button
                      key={option.id}
                      type="button"
                      variant="outline"
                      size="icon"
                      title={option.label}
                      aria-label={option.label}
                      aria-pressed={icon === option.id}
                      className={cn(
                        "size-9 rounded-full bg-background",
                        icon === option.id && "border-primary bg-secondary",
                      )}
                      onClick={() => setIcon(option.id)}
                    >
                      <Icon className="size-4" />
                    </Button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Warna</p>
              <div className="flex flex-wrap gap-2">
                {budgetColorOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={option.label}
                    aria-pressed={color === option.id}
                    onClick={() => setColor(option.id)}
                    className={cn(
                      "size-8 rounded-full transition-transform",
                      option.id,
                      color === option.id && "ring-2 ring-ring ring-offset-2 scale-105",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isSavingBudget}
            className="h-12 w-full rounded-full text-sm font-medium"
          >
            {isSavingBudget ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Menyimpan anggaran...
              </>
            ) : isEditing ? (
              "Simpan perubahan"
            ) : (
              "Simpan anggaran"
            )}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function AccountFormSheet({
  open,
  editingAccount,
  onOpenChange,
}: {
  open: boolean;
  editingAccount: DemoAccount | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { addAccount, updateAccount, isSavingAccount } = useFinanceDemo();
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("bank");
  const [initialBalance, setInitialBalance] = useState("0");
  const [subtitle, setSubtitle] = useState("");

  const isEditing = editingAccount !== null;

  const accountTypeLabel = (type: AccountType) =>
    accountTypeOptions.find((option) => option.value === type)?.label ?? "Rekening bank";

  useEffect(() => {
    if (!open) return;
    if (editingAccount) {
      setName(editingAccount.name);
      setAccountType(editingAccount.type);
      setInitialBalance(String(editingAccount.balance));
      setSubtitle(editingAccount.subtitle);
    } else {
      setName("");
      setAccountType("bank");
      setInitialBalance("0");
      setSubtitle("");
    }
  }, [editingAccount, open]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const numericBalance = Number(initialBalance.replace(",", "."));
    const trimmedSubtitle = subtitle.trim() || accountTypeLabel(accountType);

    if (!trimmedName) return;

    try {
      if (editingAccount) {
        await updateAccount({
          id: editingAccount.id,
          name: trimmedName,
          type: accountType,
          subtitle: trimmedSubtitle,
        });
      } else {
        if (!Number.isFinite(numericBalance) || numericBalance < 0) return;
        await addAccount({
          name: trimmedName,
          type: accountType,
          initialBalance: numericBalance,
          subtitle: trimmedSubtitle,
        });
      }
      onOpenChange(false);
    } catch {
      // Error toast is handled by mutation.
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-full sm:max-w-[460px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7"
      >
        <SheetHeader className="mb-6 pr-7 text-left">
          <SheetTitle className="text-xl">
            {isEditing ? "Edit akun & dompet" : "Tambah akun baru"}
          </SheetTitle>
          <SheetDescription>
            {isEditing
              ? "Perbarui nama, jenis, atau keterangan akun di Supabase."
              : "Akun baru akan tersimpan permanen di Supabase."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <div>
            <label
              htmlFor="account-name"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Nama akun
            </label>
            <Input
              id="account-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Jago, OVO, BRI"
              className="h-11 text-sm"
              required
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Jenis akun</p>
            <div className="grid grid-cols-2 gap-2">
              {accountTypeOptions.map((option) => {
                const Icon = getAccountIconComponent(option.value);
                return (
                  <Button
                    key={option.value}
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-10 justify-start rounded-full bg-background px-3 text-xs",
                      accountType === option.value && "border-primary bg-secondary text-foreground",
                    )}
                    aria-pressed={accountType === option.value}
                    onClick={() => setAccountType(option.value)}
                  >
                    <Icon className="size-3.5" />
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {!isEditing ? (
            <div>
              <label
                htmlFor="account-balance"
                className="mb-2 block text-xs font-medium text-muted-foreground"
              >
                Saldo awal
              </label>
              <div className="flex items-center gap-2 border-b border-border pb-2">
                <span className="text-base text-muted-foreground">Rp</span>
                <Input
                  id="account-balance"
                  type="number"
                  min="0"
                  step="1"
                  value={initialBalance}
                  onChange={(event) => setInitialBalance(event.target.value)}
                  inputMode="numeric"
                  className="h-11 border-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
                  required
                />
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-border bg-secondary/40 px-3 py-2.5 text-xs text-muted-foreground">
              Saldo saat ini:{" "}
              <span className="font-semibold text-foreground">
                {formatCurrency(editingAccount.balance)}
              </span>
              . Gunakan menu Rekonsiliasi saldo untuk menyesuaikan nominal saldo.
            </div>
          )}

          <div>
            <label
              htmlFor="account-subtitle"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Keterangan
            </label>
            <Input
              id="account-subtitle"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="Opsional, misal Tabungan · 4567"
              className="h-11 text-sm"
            />
          </div>

          <Button
            type="submit"
            disabled={isSavingAccount}
            className="h-12 w-full rounded-full text-sm font-medium"
          >
            {isSavingAccount ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Menyimpan akun...
              </>
            ) : isEditing ? (
              "Simpan perubahan"
            ) : (
              "Simpan akun"
            )}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function ReconcileSheet({
  open,
  initialAccountId,
  onOpenChange,
}: {
  open: boolean;
  initialAccountId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { accounts, reconcileAccount, isSavingTransaction } = useFinanceDemo();
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [actualBalance, setActualBalance] = useState("");
  const [note, setNote] = useState("");

  const activeAccount =
    accounts.find((item) => item.id === (selectedAccountId ?? initialAccountId)) ??
    accounts[0] ??
    null;

  useEffect(() => {
    if (!open) return;
    const target = accounts.find((item) => item.id === initialAccountId) ?? accounts[0] ?? null;
    setSelectedAccountId(target?.id ?? null);
    setActualBalance(target ? String(target.balance) : "0");
    setNote("");
  }, [accounts, initialAccountId, open]);

  const handleSelectAccount = (account: DemoAccount) => {
    setSelectedAccountId(account.id);
    setActualBalance(String(account.balance));
  };

  const parsedActual = Number(actualBalance.replace(",", "."));
  const diff =
    activeAccount && Number.isFinite(parsedActual) ? parsedActual - activeAccount.balance : 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeAccount || !Number.isFinite(parsedActual) || parsedActual < 0) return;

    try {
      await reconcileAccount({
        accountId: activeAccount.id,
        actualBalance: parsedActual,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      onOpenChange(false);
    } catch {
      // Error toast is handled by mutation.
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-x-hidden overflow-y-auto rounded-t-xl px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[calc(100%-2rem)] sm:max-w-[540px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-7"
      >
        <SheetHeader className="mb-5 pr-7 text-left">
          <SheetTitle className="text-xl">Rekonsiliasi saldo</SheetTitle>
          <SheetDescription>
            Cocokkan saldo aplikasi dengan saldo aktual. Selisih dicatat sebagai transaksi
            penyesuaian.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Pilih akun</p>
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
                      activeAccount?.id === item.id &&
                        "border-primary bg-secondary text-foreground",
                    )}
                    onClick={() => handleSelectAccount(item)}
                  >
                    <Icon className="size-3.5" />
                    {item.name}
                  </Button>
                );
              })}
            </div>
          </div>

          {activeAccount && (
            <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Saldo tercatat saat ini</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(activeAccount.balance)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                <span className="text-xs text-muted-foreground">Selisih penyesuaian</span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    diff > 0 ? "text-income" : diff < 0 ? "text-expense" : "text-muted-foreground",
                  )}
                >
                  {diff === 0
                    ? "Sesuai (Rp 0)"
                    : `${diff > 0 ? "+" : "−"}${formatCurrency(Math.abs(diff))}`}
                </span>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="reconcile-actual"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Saldo aktual
            </label>
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <span className="text-base text-muted-foreground">Rp</span>
              <Input
                id="reconcile-actual"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={actualBalance}
                onChange={(event) => setActualBalance(event.target.value)}
                className="h-11 border-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reconcile-note"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Catatan penyesuaian
            </label>
            <Input
              id="reconcile-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Opsional, misal Cek mutasi bank akhir bulan"
              className="h-11 text-sm"
            />
          </div>

          <Button
            type="submit"
            disabled={!activeAccount || isSavingTransaction}
            className="h-12 w-full rounded-full text-sm font-medium"
          >
            {isSavingTransaction ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Menyimpan penyesuaian...
              </>
            ) : (
              "Simpan penyesuaian"
            )}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
