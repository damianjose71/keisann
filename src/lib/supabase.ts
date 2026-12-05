import { createClient } from "@supabase/supabase-js";

// Supabase URL and key from environment variables.
// The publishable key is the modern name; the anon key is kept as fallback.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)?.trim();

const isValidUrl = (() => {
  if (!supabaseUrl) return false;
  try {
    const parsed = new URL(supabaseUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
})();

export const isSupabaseConfigured = Boolean(isValidUrl && supabaseKey);

export const supabaseConfigError: string | null = isSupabaseConfigured
  ? null
  : "Supabase no está configurado. Define NEXT_PUBLIC_SUPABASE_URL y " +
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local y reinicia el servidor.";

// Validate environment variables in development
if (supabaseConfigError) {
  console.warn(`⚠️  ${supabaseConfigError}`);
}

// Only used as a fallback so importing the module never crashes. All writes
// check `isSupabaseConfigured` first and show `supabaseConfigError` instead of
// silently sending data to a fake project.
export const supabase = createClient(
  isValidUrl && supabaseUrl ? supabaseUrl : "https://placeholder.supabase.co",
  supabaseKey || "placeholder-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: typeof window !== "undefined" 
        ? window.localStorage 
        : undefined,
    },
    db: {
      schema: "public",
    },
  }
);

// Export singleton instance
export default supabase;
