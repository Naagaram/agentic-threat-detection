import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg:       "hsl(var(--bg))",
        surface:  "hsl(var(--surface))",
        surface2: "hsl(var(--surface2))",
        border:   "hsl(var(--border))",
        "border-bright": "hsl(var(--border-bright))",
        fg:       "hsl(var(--fg))",
        secondary:"hsl(var(--secondary))",
        muted:    "hsl(var(--muted))",
        accent:   "#f59e0b",
        "accent-dim": "#78490a",
        low:      "#52525b",
        medium:   "#ca8a04",
        high:     "#ea580c",
        critical: "#e11d48",
      },
      fontFamily: {
        sans: ["'Barlow Condensed'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "monospace"],
      },
      fontSize: {
        "2xs": ["0.65rem", { lineHeight: "1rem" }],
      },
      boxShadow: {
        card:    "0 1px 3px rgba(0,0,0,0.6)",
        "amber-glow": "0 0 12px rgba(245,158,11,0.25)",
      },
      backgroundImage: {
        "dot-grid":
          "radial-gradient(circle at 1px 1px, rgba(100,100,160,0.12) 1px, transparent 0)",
        "scan-line":
          "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)",
      },
    },
  },
  plugins: [],
};

export default config;
