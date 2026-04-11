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

  // No mostrar header en la pantalla de login
  if (pathname === "/login") return null;

  return (
    <header className="bg-meli-yellow border-b border-yellow-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <span className="text-2xl font-black text-gray-900 tracking-tight">ML</span>
          <span className="text-sm font-semibold text-gray-700">Comparador de Catálogo</span>
          {session?.role === "admin" && (
            <a
              href="/admin"
              className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-gray-900 text-white"
                  : "text-gray-700 hover:bg-yellow-400"
              }`}
            >
              Admin
            </a>
          )}
          {pathname.startsWith("/admin") && (
            <a href="/" className="text-xs text-gray-500 hover:text-gray-800 transition-colors">
              ← Volver al comparador
            </a>
          )}
        </div>

        {/* Usuario */}
        {session && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-gray-800">{session.name}</p>
              <p className="text-[10px] text-gray-500 capitalize">
                {session.role === "admin" ? "Administrador" : "Operador"}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-gray-600 hover:text-gray-900
                         border border-gray-300 rounded-lg px-2.5 py-1.5 hover:border-gray-400
                         transition-colors bg-white/60"
            >
              Salir
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
