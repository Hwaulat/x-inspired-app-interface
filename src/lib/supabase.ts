import {
  createClient,
  type AuthChangeEvent,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const TREASURER_USERNAME_DOMAIN = "patapari.id";

export interface SessionUser {
  userId: string;
  email: string | null;
}

export function normalizeTreasurerUsernameToEmail(usernameOrEmail: string): string {
  const trimmed = usernameOrEmail.trim().toLowerCase();
  if (!trimmed) {
    throw new Error("Username bendahara wajib diisi.");
  }

  if (trimmed.includes("@")) {
    const cleanEmail = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
    if (cleanEmail.includes("@")) {
      return cleanEmail;
    }
    if (!cleanEmail) {
      throw new Error("Username bendahara wajib diisi.");
    }
    return `${cleanEmail}@${TREASURER_USERNAME_DOMAIN}`;
  }

  return `${trimmed}@${TREASURER_USERNAME_DOMAIN}`;
}

export function extractDisplayUsername(emailOrUsername: string | null | undefined): string {
  const value = (emailOrUsername ?? "").trim();
  if (!value) return "";
  const suffix = `@${TREASURER_USERNAME_DOMAIN}`;
  if (value.toLowerCase().endsWith(suffix)) {
    return value.slice(0, value.length - suffix.length);
  }
  return value;
}

let browserClient: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (typeof window === "undefined" || !isSupabaseConfigured) {
    return null;
  }

  if (!browserClient) {
    browserClient = createClient<Database>(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return browserClient;
}

function getConfiguredClientOrThrow(): SupabaseClient<Database> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      "Konfigurasi Supabase belum tersedia. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY sudah diisi.",
    );
  }
  return client;
}

function toSessionUser(session: Session | null): SessionUser | null {
  const user = session?.user;
  if (!user?.id || user.is_anonymous) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
  };
}

export async function getActiveSessionUser(): Promise<SessionUser | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }

  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) {
    throw sessionError;
  }

  const user = sessionData.session?.user;
  if (user?.is_anonymous) {
    await client.auth.signOut();
    return null;
  }

  return toSessionUser(sessionData.session);
}

export async function requireAuthenticatedSession(): Promise<SessionUser> {
  const sessionUser = await getActiveSessionUser();
  if (!sessionUser) {
    throw new Error("Sesi bendahara belum aktif. Silakan masuk dengan akun bendahara.");
  }
  return sessionUser;
}

export async function signInWithTreasurerUsername(
  username: string,
  password: string,
): Promise<SessionUser> {
  const client = getConfiguredClientOrThrow();
  const normalizedEmail = normalizeTreasurerUsernameToEmail(username);

  const { data, error } = await client.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });
  if (error) {
    throw error;
  }

  if (!data.user?.id) {
    throw new Error("Gagal masuk ke akun bendahara.");
  }

  return {
    userId: data.user.id,
    email: data.user.email ?? normalizedEmail,
  };
}

export async function signOutTreasurer(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    return;
  }

  const { error } = await client.auth.signOut();
  if (error) {
    throw error;
  }
}

export function subscribeAuthStateChange(callback: (user: SessionUser | null) => void): () => void {
  const client = getSupabaseClient();
  if (!client) {
    return () => {};
  }

  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
    if (session?.user?.is_anonymous) {
      void client.auth.signOut();
      callback(null);
      return;
    }

    callback(toSessionUser(session));
  });

  return () => {
    subscription.unsubscribe();
  };
}
