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
        meli: {
          yellow: "#FFE600",
          blue: "#3483FA",
          "blue-dark": "#2968C8",
          green: "#00A650",
          "green-light": "#39B54A",
          orange: "#FF7733",
          red: "#F23D4F",
          gray: {
            50: "#F7F7F7",
            100: "#EBEBEB",
            200: "#D9D9D9",
            300: "#999999",
            600: "#666666",
            900: "#333333",
          },
        },
      },
      fontFamily: {
        sans: ["Proxima Nova", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
