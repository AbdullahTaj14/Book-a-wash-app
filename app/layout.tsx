import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { MotionProvider } from "@/app/components/motion";
import { getUser } from "@/lib/data";
import { SITE_NAME } from "@/lib/site";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "Book a car wash at your door. Pick a time and we come to you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line bg-panel">
          <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 px-5">
            <Link href="/" className="font-display font-bold tracking-tight sm:text-lg">
              {SITE_NAME}
            </Link>
            <nav className="flex items-center gap-4 whitespace-nowrap text-[0.95rem] sm:gap-5 font-medium">
              <Suspense fallback={null}>
                <AccountLinks />
              </Suspense>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:py-14">
          <MotionProvider>{children}</MotionProvider>
        </main>
      </body>
    </html>
  );
}

async function AccountLinks() {
  const user = await getUser();
  const link = "py-2 hover:text-water";

  if (!user) {
    return (
      <>
        <Link href="/login" className={link}>Log in</Link>
        <Link href="/signup" className={link}>Sign up</Link>
      </>
    );
  }
  return (
    <>
      <Link href="/book" className={`${link} max-sm:hidden`}>Book</Link>
      <Link href="/bookings" className={link}>
        <span className="max-sm:hidden">My bookings</span>
        <span className="sm:hidden">Bookings</span>
      </Link>
      <form action={logout}>
        <button className={link}>Log out</button>
      </form>
    </>
  );
}
