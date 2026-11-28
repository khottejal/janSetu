import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Exact Stitch "Civic Trust & Clarity" Token Palette
        primary: "#001b2e",
        "on-primary": "#ffffff",
        "primary-container": "#123047",
        "on-primary-container": "#7c98b4",
        "primary-fixed": "#cde5ff",
        "primary-fixed-dim": "#adcae7",
        "on-primary-fixed": "#001d32",
        "on-primary-fixed-variant": "#2e4961",
        "inverse-primary": "#adcae7",

        secondary: "#006a61",
        "on-secondary": "#ffffff",
        "secondary-container": "#86f2e4",
        "on-secondary-container": "#006f66",
        "secondary-fixed": "#89f5e7",
        "secondary-fixed-dim": "#6bd8cb",
        "on-secondary-fixed": "#00201d",
        "on-secondary-fixed-variant": "#005049",

        tertiary: "#281500",
        "on-tertiary": "#ffffff",
        "tertiary-container": "#422805",
        "on-tertiary-container": "#b58e62",
        "tertiary-fixed": "#ffddba",
        "tertiary-fixed-dim": "#ebbf8f",
        "on-tertiary-fixed": "#2b1700",
        "on-tertiary-fixed-variant": "#5f411c",

        error: "#ba1a1a",
        "on-error": "#ffffff",
        "error-container": "#ffdad6",
        "on-error-container": "#93000a",

        surface: "#f8f9ff",
        background: "#f8f9ff",
        "surface-bright": "#f8f9ff",
        "surface-dim": "#cbdbf5",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#eff4ff",
        "surface-container": "#e5eeff",
        "surface-container-high": "#dce9ff",
        "surface-container-highest": "#d3e4fe",
        "surface-variant": "#d3e4fe",
        "surface-tint": "#46617a",
        "on-surface": "#0b1c30",
        "on-background": "#0b1c30",
        "on-surface-variant": "#43474d",
        "inverse-surface": "#213145",
        "inverse-on-surface": "#eaf1ff",
        outline: "#73777d",
        "outline-variant": "#c3c7cd",

        // Document Semantic Aliases
        "teal-bright": "#0d9488",
        "fraud-crimson": "#9f1239",
        "fraud-crimson-dark": "#881337",
        "verify-sky": "#0284c7",
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Devanagari"', "system-ui", "sans-serif"],
        heading: ['"Manrope"', '"Noto Sans Devanagari"', '"Inter"', "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(18, 48, 71, 0.06), 0 1px 2px rgba(18, 48, 71, 0.04)",
        float: "0 10px 25px -5px rgba(18, 48, 71, 0.14)",
        fab: "0 4px 12px rgba(0, 106, 97, 0.30)",
      },
    },
  },
  plugins: [],
} satisfies Config;
