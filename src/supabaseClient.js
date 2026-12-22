import { createClient } from "@supabase/supabase-js";

// ============================================================================
// KONFIGURASI SUPABASE
// Tempelkan URL Supabase dan Public Key (Anon/Publishable) Anda di bawah ini:
// ============================================================================

// 1. Ganti dengan URL Supabase Project Anda:
const SUPABASE_URL = "https://rpowcoovlcpxllpuoheo.supabase.co";

// 2. Ganti dengan Supabase Anon / Publishable Key Anda:
const SUPABASE_PUBLIC_KEY = "sb_publishable_uJrHe-bFXQgvtPEBVmguXg_yFA-WuLl";

// Storage adapter for Supabase browser session persistence:
// - If 'supabase_remember_me' is true: session persists across browser restarts via localStorage.
// - If 'supabase_remember_me' is false: session is scoped only to current browser session via sessionStorage.
const sessionPersistenceStorage = {
  getItem: (key) => {
    if (typeof window === "undefined") return null;
    const isRemembered = window.localStorage.getItem("supabase_remember_me") === "true";
    if (isRemembered) {
      return window.localStorage.getItem(key);
    }
    return window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key);
  },
  setItem: (key, value) => {
    if (typeof window === "undefined") return;
    const isRemembered = window.localStorage.getItem("supabase_remember_me") === "true";
    if (isRemembered) {
      window.localStorage.setItem(key, value);
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, value);
      window.localStorage.removeItem(key);
    }
  },
  removeItem: (key) => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

// Inisialisasi dan ekspor client Supabase dengan browser session persistence
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
  auth: {
    storage: sessionPersistenceStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export default supabase;
