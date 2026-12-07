"use client";

import { useActionState, useState } from "react";
import { haveCode, sendCode, verifyCode, type SignInState } from "./actions";

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-[#8C1515] focus:outline-none";
const primaryButton =
  "w-full rounded-lg bg-[#8C1515] px-4 py-3 font-medium text-white hover:bg-[#6f1010] disabled:opacity-60";

// One state machine for both steps: each action returns the next step to show.
async function dispatch(prev: SignInState, formData: FormData): Promise<SignInState> {
  const intent = formData.get("intent");
  if (intent === "verify") return verifyCode(prev, formData);
  if (intent === "have-code") return haveCode(prev, formData);
  if (intent === "start-over") return { step: "email", email: prev.step === "code" ? prev.email : undefined };
  return sendCode(prev, formData);
}

/** @param domain the only email domain allowed (e.g. "stanford.edu"), or null for any email */
export function CodeSignIn({ domain }: { domain: string | null }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(dispatch, { step: "email" });
  const [email, setEmail] = useState(state.email ?? "");

  if (state.step === "email") {
    return (
      <form action={action} className="space-y-3">
        <label className="block text-sm font-medium text-gray-700" htmlFor="email">
          {domain === "stanford.edu" ? "Stanford email" : domain ? `Your @${domain} email` : "Email"}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={domain === "stanford.edu" ? "sunetid@stanford.edu" : domain ? `you@${domain}` : "you@example.com"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button type="submit" name="intent" value="send" disabled={pending} className={primaryButton}>
          {pending ? "Sending…" : "Email me a sign-in code"}
        </button>
        <button
          type="submit"
          name="intent"
          value="have-code"
          formNoValidate
          disabled={pending}
          className="w-full text-sm text-gray-600 hover:text-gray-900"
        >
          I already have a code
        </button>
      </form>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="email" value={state.email} />
      {state.notice && <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">{state.notice}</p>}
      <label className="block text-sm font-medium text-gray-700" htmlFor="code">
        Sign-in code for <span className="font-semibold">{state.email}</span>
      </label>
      <input
        id="code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        placeholder="Enter the code"
        maxLength={12}
        className={`${inputClass} text-center text-2xl tracking-[0.3em]`}
      />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" name="intent" value="verify" disabled={pending} className={primaryButton}>
        {pending ? "Checking…" : "Sign in"}
      </button>
      <div className="flex justify-between text-sm text-gray-600">
        <button type="submit" name="intent" value="send" formNoValidate disabled={pending} className="hover:text-gray-900">
          Send a new code
        </button>
        <button type="submit" name="intent" value="start-over" formNoValidate disabled={pending} className="hover:text-gray-900">
          Use a different email
        </button>
      </div>
      <p className="text-xs text-gray-500">The code works on any device. It can take a minute to arrive; check spam.</p>
    </form>
  );
}
