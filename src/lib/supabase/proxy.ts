// Runs before every page request (called from src/proxy.ts).
// 1. Refreshes the user's login session cookie if it is about to expire.
// 2. Sends signed-out visitors to /login for any page that isn't public.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

const PUBLIC_PATHS = ["/login", "/auth"];

export async function updateSession(request: NextRequest) {
  const { url, key } = supabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // getClaims() verifies the session token. Don't put other code between
  // createServerClient and this call, or sessions can randomly log out.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;

  // If Supabase sends someone back to a page other than /auth/callback (e.g. the home page,
  // when the redirect URL isn't allow-listed), finish the sign-in instead of dropping the code.
  const code = request.nextUrl.searchParams.get("code");
  if (!signedIn && code && !path.startsWith("/auth")) {
    const callback = request.nextUrl.clone();
    callback.pathname = "/auth/callback";
    callback.search = `?code=${encodeURIComponent(code)}`;
    return NextResponse.redirect(callback);
  }
  const authError = request.nextUrl.searchParams.get("error_code") ?? request.nextUrl.searchParams.get("error");
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  // Local development only: browse without signing in (never works in production builds).
  const devSkip = process.env.NODE_ENV === "development" && process.env.DEV_SKIP_AUTH === "true";
  if (!signedIn && !isPublic && !devSkip) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = authError ? "?error=sign_in_failed" : "";
    return NextResponse.redirect(loginUrl);
  }

  return response;
}
