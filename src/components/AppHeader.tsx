"use client";

import { useRouter, usePathname } from "next/navigation";
import type { SessionUser } from "@/lib/auth/types";

interface Props {
  session: SessionUser | null;
}

export function AppHeader({ session }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await fetch("/api/app-auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (pathname === "/login") return null;

  return (
    <header className="bg-ui-surface border-b border-ui-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {/* Icono */}
            <div className="w-7 h-7 rounded-lg bg-accent-blue/10 border border-accent-blue/30
                            flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-accent-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-sm font-bold text-ui-text tracking-tight">
              Comparador <span className="text-accent-blue">MeLi</span>
            </span>
          </div>

          {session?.role === "admin" && (
            <a
              href="/admin"
              className={`text-xs font-medium px-2.5 py-1 rounded-lg transition-colors border ${
                pathname.startsWith("/admin")
                  ? "bg-accent-blue/15 border-accent-blue/40 text-accent-blue-2"
                  : "border-ui-border text-ui-muted hover:border-ui-border2 hover:text-ui-text"
              }`}
            >
              Admin
            </a>
          )}
          {pathname.startsWith("/admin") && (
            <a href="/" className="text-xs text-ui-muted hover:text-accent-blue-2 transition-colors">
              ← Volver
            </a>
          )}
        </div>

        {/* Usuario */}
        {session && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-ui-text">{session.name}</p>
              <p className="text-[10px] text-ui-muted capitalize">
                {session.role === "admin" ? "Administrador" : "Operador"}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-ui-muted hover:text-ui-text
                         border border-ui-border hover:border-ui-border2 rounded-lg
                         px-2.5 py-1.5 transition-all bg-ui-elevated"
            >
              Salir
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
