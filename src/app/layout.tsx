import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/LogoutButton";

export const metadata: Metadata = {
  title: "Analista de Call",
  description: "Analise inteligente de calls de vendas - assessoria de marketing",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="pt-BR">
      <body className="min-h-screen">
        {user && (
          <header className="border-b border-border bg-panel">
            <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-6">
                <Link href="/" className="font-semibold">
                  Analista de Call
                </Link>
                <nav className="flex gap-4 text-sm text-muted">
                  <Link href="/" className="hover:text-ink">
                    Calls
                  </Link>
                  <Link href="/calls/new" className="hover:text-ink">
                    Nova analise
                  </Link>
                </nav>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <span>{user.email}</span>
                <LogoutButton />
              </div>
            </div>
          </header>
        )}
        <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
