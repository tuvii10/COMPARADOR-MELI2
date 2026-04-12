import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Corporate light palette — white + navy blue accents
        ui: {
          bg:       "#f0f4f8",   // page background — soft blue-gray
          surface:  "#ffffff",   // card background
          elevated: "#f8fafc",   // elevated section (slate-50)
          border:   "#e2e8f0",   // default border (slate-200)
          border2:  "#94a3b8",   // hover border (slate-400)
          text:     "#0f172a",   // primary text (slate-900)
          muted:    "#475569",   // muted text (slate-600)
          faint:    "#94a3b8",   // faintest text (slate-400)
        },
        accent: {
          blue:     "#1d4ed8",   // deep blue-700 — el azul oscuro
          "blue-2": "#2563eb",   // blue-600 — hover/links
          glow:     "#1e3a8a",   // blue-900
        },
        // Keep for MeLi branding references
        meli: {
          yellow: "#FFE600",
          blue:   "#3483FA",
          "blue-dark": "#2968C8",
          green:  "#00A650",
          orange: "#FF7733",
          red:    "#F23D4F",
        },
      },
      fontFamily: {
        sans: ["Inter", "Arial", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      boxShadow: {
        "glow-blue": "0 0 20px -4px rgba(29,78,216,0.18)",
        "glow-blue-sm": "0 0 10px -4px rgba(29,78,216,0.2)",
        "card": "0 1px 4px 0 rgba(15,23,42,0.07), 0 1px 2px -1px rgba(15,23,42,0.05)",
      },
      backgroundImage: {
        "grid-subtle": "radial-gradient(circle, rgba(29,78,216,0.06) 1px, transparent 1px)",
      },
      backgroundSize: {
        "grid": "32px 32px",
      },
    },
  },
  plugins: [],
};

export default config;
