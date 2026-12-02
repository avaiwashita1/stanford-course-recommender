// Shared layout for every signed-in page: top navigation bar.
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const isGuest = data?.claims?.is_anonymous === true;
  const email = isGuest ? "Guest" : (data?.claims?.email as string | undefined);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-gray-200 bg-white print:hidden">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <Link href="/" className="font-semibold text-[#8C1515]">
              Course Recommender
            </Link>
            <Link href="/recommend" className="text-gray-700 hover:text-black">
              Recommendations
            </Link>
            <Link href="/major" className="text-gray-700 hover:text-black">
              My major
            </Link>
            <Link href="/plan" className="text-gray-700 hover:text-black">
              My plan
            </Link>
            <Link href="/my-courses" className="text-gray-700 hover:text-black">
              My courses
            </Link>
            <Link href="/courses" className="text-gray-700 hover:text-black">
              Search courses
            </Link>
          </nav>
          <form action="/auth/signout" method="post" className="flex items-center gap-3 text-sm">
            <span className="hidden text-gray-500 sm:inline">{email}</span>
            <button className="rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-50">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
