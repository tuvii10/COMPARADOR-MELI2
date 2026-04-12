import type { Metadata } from "next";
import "./globals.css";
import { getSession } from "@/lib/auth/session";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: "Comparador de Catálogo — MercadoLibre Argentina",
  description: "Analizá y compará vendedores dentro de un catálogo de Mercado Libre Argentina.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let session = null;
  try {
    session = await getSession();
  } catch {}

  return (
    <html lang="es">
      <body className="min-h-screen bg-ui-bg overflow-x-hidden">

        {/* Fondo estático — grid + degradado suave */}
        <div className="fixed inset-0 pointer-events-none -z-10">
          <div className="absolute inset-0 bg-grid-subtle bg-grid" />
          {/* Degradado superior izquierdo */}
          <div className="absolute -top-60 -left-60 w-[700px] h-[700px] rounded-full
                          bg-accent-blue/8 blur-[160px]" />
          {/* Degradado inferior derecho */}
          <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full
                          bg-accent-blue/5 blur-[140px]" />
          {/* Líneas decorativas verticales */}
          <div className="absolute inset-y-0 left-[20%] w-px
                          bg-gradient-to-b from-transparent via-accent-blue/15 to-transparent" />
          <div className="absolute inset-y-0 right-[20%] w-px
                          bg-gradient-to-b from-transparent via-accent-blue/15 to-transparent" />
        </div>

        <AppHeader session={session} />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
          {children}
        </main>

        <footer className="mt-20 border-t border-ui-border py-6 relative">
          <div className="absolute top-0 inset-x-0 h-px
                          bg-gradient-to-r from-transparent via-accent-blue/25 to-transparent" />
          <p className="text-center text-xs text-ui-muted font-mono tracking-wide">
            SISTEMA DE COMPARACIÓN — MERCADOLIBRE ARGENTINA &nbsp;·&nbsp; No afiliado con MercadoLibre
          </p>
        </footer>
      </body>
    </html>
  );
}
