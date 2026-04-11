import type { Metadata } from "next";
import "./globals.css";
import { getSession } from "@/lib/auth/session";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: "Comparador de Catálogo MercadoLibre",
  description: "Analizá y compará vendedores dentro de un catálogo de Mercado Libre Argentina.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let session = null;
  try {
    session = await getSession();
  } catch {
    // No hay sesión (ej: en /login)
  }

  return (
    <html lang="es">
      <body className="min-h-screen bg-ui-bg bg-grid-subtle bg-grid">
        <AppHeader session={session} />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="mt-16 border-t border-ui-border py-6 text-center text-xs text-ui-muted">
          Datos obtenidos de la API pública de MercadoLibre. No afiliado con MercadoLibre.
        </footer>
      </body>
    </html>
  );
}
