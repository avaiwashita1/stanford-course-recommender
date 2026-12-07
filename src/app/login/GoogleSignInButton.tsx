"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function GoogleSignInButton({ domain }: { domain: string | null }) {
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        // Hint Google to show accounts from the allowed domain first. The real check happens on the server.
        queryParams: domain ? { hd: domain, prompt: "select_account" } : { prompt: "select_account" },
      },
    });
  }

  return (
    <button
      onClick={signIn}
      disabled={loading}
      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-60"
    >
      {loading ? "Redirecting to Google…" : "Sign in with Google"}
    </button>
  );
}
