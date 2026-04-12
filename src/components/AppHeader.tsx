"use client";

import { useRouter, usePathname } from "next/navigation";
import type { SessionUser } from "@/lib/auth/types";

interface Props {
  session: SessionUser | null;
}

export function AppHeader({ session }: Props) {
  const router   = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await fetch("/api/app-auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (pathname === "/login") return null;

  return (
    <header className="bg-ui-surface/90 backdrop-blur-sm border-b border-ui-border sticky top-0 z-30">
      {/* Línea azul superior */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-accent-blue/60 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center gap-5">
          <a href="/" className="flex items-center gap-3 group">
            {/* Icono */}
            <div className="w-8 h-8 rounded-lg bg-accent-blue/10 border border-accent-blue/25
                            flex items-center justify-center shrink-0
                            group-hover:border-accent-blue/50 transition-colors">
              <svg className="w-4 h-4 text-accent-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            {/* Nombre */}
            <div>
              <p className="text-sm font-black text-ui-text tracking-tight leading-none">
                Comparador <span className="text-accent-blue">MeLi</span>
              </p>
              <p className="text-[10px] text-ui-muted font-mono tracking-widest uppercase leading-none mt-0.5">
                Argentina · MLA
              </p>
            </div>
          </a>

          {/* Separador */}
          <div className="h-6 w-px bg-ui-border hidden sm:block" />

          {/* Estado del sistema */}
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-[11px] font-mono text-ui-muted uppercase tracking-widest">
              Sistema activo
            </span>
          </div>

          {/* Admin link */}
          {session?.role === "admin" && (
            <>
              <div className="h-6 w-px bg-ui-border hidden sm:block" />
              <a
                href="/admin"
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors border ${
                  pathname.startsWith("/admin")
                    ? "bg-accent-blue/15 border-accent-blue/40 text-accent-blue-2"
                    : "border-ui-border text-ui-muted hover:border-ui-border2 hover:text-ui-text"
                }`}
              >
                Admin
              </a>
            </>
          )}
          {pathname.startsWith("/admin") && (
            <a href="/" className="text-xs text-ui-muted hover:text-accent-blue transition-colors">
              ← Comparador
            </a>
          )}
        </div>

        {/* Usuario */}
        {session && (
          <div className="flex items-center gap-3">
            {/* Info usuario */}
            <div className="hidden sm:flex items-center gap-2.5">
              {/* Avatar */}
              <div className="w-8 h-8 rounded-lg bg-accent-blue/10 border border-accent-blue/20
                              flex items-center justify-center shrink-0">
                <span className="text-sm font-black text-accent-blue">
                  {session.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-ui-text leading-none">{session.name}</p>
                <p className="text-[10px] text-ui-muted font-mono uppercase tracking-widest leading-none mt-0.5">
                  {session.role === "admin" ? "Administrador" : "Operador"}
                </p>
              </div>
            </div>

            <div className="h-6 w-px bg-ui-border" />

            <button
              onClick={handleLogout}
              className="text-xs font-mono font-medium text-ui-muted hover:text-ui-text
                         border border-ui-border hover:border-ui-border2 rounded-lg
                         px-3 py-1.5 transition-colors bg-ui-elevated/50 tracking-wider"
            >
              SALIR
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
