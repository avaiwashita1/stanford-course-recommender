"use server";

import { redirect } from "next/navigation";
import { isAllowedEmail } from "@/lib/auth/allowed-email";
import { normalizeCode, normalizeEmail } from "@/lib/auth/code";
import { createClient } from "@/lib/supabase/server";

export type SignInState =
  | { step: "email"; error?: string; email?: string }
  | { step: "code"; email: string; error?: string; notice?: string };

const domain = () => process.env.ALLOWED_EMAIL_DOMAIN;

// Step 1: email the student a one-time code. The domain is checked *before* sending,
// so we never email non-Stanford addresses.
export async function sendCode(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { step: "email", error: "Please enter a valid email address." };
  if (!isAllowedEmail(email, domain())) {
    return { step: "email", email, error: `Please use your @${domain()} email address.` };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    const rateLimited = error.status === 429 || /rate limit|security purposes/i.test(error.message);
    return {
      step: "email",
      email,
      error: rateLimited
        ? "Too many codes were requested recently. Please wait a minute and try again, or use a code you already received."
        : "Couldn't send the code. Please try again.",
    };
  }
  return { step: "code", email, notice: `We emailed a sign-in code to ${email}.` };
}

// Step 2: check the code. On success Supabase sets the session cookie and we go home.
export async function verifyCode(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(formData.get("email"));
  const token = normalizeCode(formData.get("code"));
  if (!email) return { step: "email", error: "Please enter your email address." };
  if (!token) return { step: "code", email, error: "Enter the code from the email (digits only)." };
  if (!isAllowedEmail(email, domain())) {
    return { step: "email", email, error: `Please use your @${domain()} email address.` };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    return { step: "code", email, error: "That code is wrong or has expired. Check the latest email, or request a new code." };
  }
  redirect("/");
}

// Lets someone who already has a code (e.g. requested on their phone) skip step 1.
export async function haveCode(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { step: "email", error: "Enter your email first, then the code." };
  return { step: "code", email };
}

export type GuestState = { error?: string };

// "Continue as guest": a Supabase anonymous account. The student gets their own private
// data (courses, plan) tied to this browser, with no email needed.
export async function continueAsGuest(): Promise<GuestState> {
  if (process.env.ALLOW_GUEST === "false") return { error: "Guest access is turned off." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.error("continueAsGuest failed", error.message);
    const disabled = /anonymous sign-ins are disabled/i.test(error.message);
    return {
      error: disabled
        ? "Guest access isn't enabled yet (Supabase → Authentication → Sign In / Providers → Allow anonymous sign-ins)."
        : "Couldn't start a guest session. Please try again.",
    };
  }
  redirect("/");
}
