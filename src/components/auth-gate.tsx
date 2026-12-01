import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, User } from "lucide-react";

import { PatapariLogo } from "@/components/patapari-logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatSupabaseError, useFinanceDemo } from "@/lib/finance-demo";

export function AuthGate() {
  const { enterAsMember, signInTreasurer } = useFinanceDemo();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleTreasurerSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setAuthError("Username dan kata sandi bendahara wajib diisi.");
      return;
    }

    setAuthError(null);
    setIsSubmitting(true);

    try {
      await signInTreasurer(trimmedUsername, password);
    } catch (error) {
      setAuthError(formatSupabaseError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background pt-[66px] text-foreground md:pt-0">
      <header className="fixed inset-x-0 top-0 z-30 flex h-[66px] items-center justify-between border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground sm:px-6 md:static md:inset-auto lg:px-10">
        <div className="flex items-center gap-2.5">
          <PatapariLogo className="size-9" />
          <span className="text-[16px] font-semibold">Finance Patapari</span>
        </div>
        <span className="text-xs font-medium uppercase text-sidebar-foreground/80">
          PATAPARI COST
        </span>
      </header>

      <main className="m-4 flex flex-1 items-center justify-center md:m-8">
        <div className="finance-card w-full max-w-[460px] overflow-hidden p-6 sm:p-8">
          <div className="mb-5">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Keuangan Alumni PATAPARI 2019
            </p>
            <h1 className="mt-2 text-2xl font-semibold">Pilih Akses Masuk</h1>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              Masuk langsung sebagai User Biasa untuk memantau laporan, atau login sebagai Bendahara
              untuk mengelola transaksi.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/45 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">User Biasa</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Akses hanya-lihat menu Dashboard dan Anggaran tanpa username atau kata sandi.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="mt-3 h-10 w-full rounded-full bg-background text-sm font-medium"
              onClick={enterAsMember}
            >
              Masuk sebagai User Biasa
              <ArrowRight className="size-4" />
            </Button>
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium uppercase text-muted-foreground">
              Login Bendahara
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          {authError && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="size-4" />
              <AlertTitle>Gagal masuk</AlertTitle>
              <AlertDescription>{authError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleTreasurerSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <label htmlFor="treasurer-username" className="text-sm font-medium">
                Username bendahara
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="treasurer-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="Masukkan username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="h-11 rounded-md border-border bg-background pl-10 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <label htmlFor="treasurer-password" className="text-sm font-medium">
                Kata sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="treasurer-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 rounded-md border-border bg-background pl-10 pr-10 text-sm"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 h-11 w-full rounded-full text-sm font-medium"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Masuk sebagai Bendahara
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
