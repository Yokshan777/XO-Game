import { createBrowserClient, isBrowser } from "@supabase/ssr";

export function createBrowserSupabaseClient() {
  if (!isBrowser()) {
    throw new Error("createBrowserSupabaseClient must only be called on the client");
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
