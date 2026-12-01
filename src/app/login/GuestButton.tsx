"use client";

import { useActionState } from "react";
import { continueAsGuest, type GuestState } from "./actions";

export function GuestButton() {
  const [state, action, pending] = useActionState<GuestState>(continueAsGuest, {});
  return (
    <form action={action} className="space-y-2">
      <button
        disabled={pending}
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-60"
      >
        {pending ? "Starting…" : "Continue as guest"}
      </button>
      <p className="text-center text-xs text-gray-500">No email needed. Your courses and plan are saved in this browser only.</p>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
