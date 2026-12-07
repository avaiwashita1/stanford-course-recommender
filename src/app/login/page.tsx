import { GoogleSignInButton } from "./GoogleSignInButton";
import { CodeSignIn } from "./CodeSignIn";
import { GuestButton } from "./GuestButton";

// ALLOWED_EMAIL_DOMAIN (e.g. "stanford.edu") limits sign-in to one domain; empty allows any email.
const domain = process.env.ALLOWED_EMAIL_DOMAIN?.trim().toLowerCase() || null;

const ERRORS: Record<string, string> = {
  domain_not_allowed: domain ? `Please sign in with your @${domain} account.` : "That account isn't allowed.",
  sign_in_failed: "Sign-in failed or the link expired. Please request a sign-in code below.",
  missing_code: "Sign-in was interrupted. Please try again.",
};

// Google sign-in is hidden until its Google Cloud setup is done (see README).
const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";
// Guest access (Supabase anonymous sign-in) is on unless ALLOW_GUEST=false.
const guestEnabled = process.env.ALLOW_GUEST !== "false";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold">Course Recommender</h1>
          <p className="text-sm text-gray-600">
            Personalized, prerequisite-checked Stanford course recommendations.
          </p>
        </div>
        {message && (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{message}</p>
        )}
        {guestEnabled && (
          <>
            <GuestButton />
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <div className="h-px flex-1 bg-gray-200" /> or sign in with your {domain === "stanford.edu" ? "Stanford email" : "email"} <div className="h-px flex-1 bg-gray-200" />
            </div>
          </>
        )}
        <CodeSignIn domain={domain} />
        {googleEnabled && (
          <>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <div className="h-px flex-1 bg-gray-200" /> or <div className="h-px flex-1 bg-gray-200" />
            </div>
            <GoogleSignInButton domain={domain} />
          </>
        )}
      </div>
    </main>
  );
}
