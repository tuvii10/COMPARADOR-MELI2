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
        // Futuristic dark palette
        ui: {
          bg:       "#070d1a",   // page background
          surface:  "#0c1526",   // card background
          elevated: "#111e36",   // elevated card / hover
          border:   "#1a2a45",   // default border
          border2:  "#2a4070",   // hover border
          text:     "#cbd5e1",   // primary text
          muted:    "#64748b",   // muted text
          faint:    "#334155",   // faintest text / dividers
        },
        accent: {
          blue:     "#3b82f6",
          "blue-2": "#60a5fa",
          glow:     "#1d4ed8",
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
        "glow-blue": "0 0 20px -4px rgba(59,130,246,0.25)",
        "glow-blue-sm": "0 0 10px -4px rgba(59,130,246,0.3)",
        "card": "0 4px 24px -4px rgba(0,0,0,0.5)",
      },
      backgroundImage: {
        "grid-subtle": "radial-gradient(circle, rgba(59,130,246,0.04) 1px, transparent 1px)",
      },
      backgroundSize: {
        "grid": "32px 32px",
      },
    },
  },
  plugins: [],
};

export default config;
