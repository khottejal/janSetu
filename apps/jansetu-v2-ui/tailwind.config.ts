import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F8FAFC",
        surface: {
          DEFAULT: "#f7f9fb",
          lowest: "#ffffff",
          low: "#f2f4f6",
          base: "#eceef0",
          high: "#e6e8ea",
          highest: "#e0e3e5",
          sidebar: "#F1F5F9",
        },
        ink: {
          DEFAULT: "#0F172A",
          variant: "#434655",
          muted: "#64748B",
        },
        line: {
          DEFAULT: "#E2E8F0",
          subtle: "#E5E7EB",
          strong: "#CBD5E1",
        },
        primary: {
          DEFAULT: "#2563EB",
          dark: "#004AC6",
          hover: "#1D4ED8",
          soft: "#EFF6FF",
          ring: "#DBEAFE",
        },
        success: {
          DEFAULT: "#059669",
          dark: "#006243",
          soft: "#ECFDF5",
          border: "#A7F3D0",
        },
        warning: {
          DEFAULT: "#D97706",
          soft: "#FFFBEB",
          border: "#FDE68A",
        },
        danger: {
          DEFAULT: "#DC2626",
          dark: "#BA1A1A",
          soft: "#FEF2F2",
          border: "#FECACA",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sm: "0.25rem",
        DEFAULT: "0.5rem",
        md: "0.75rem",
        lg: "1rem",
        xl: "1.5rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04)",
        popover: "0 8px 24px -4px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04)",
        focus: "0 0 0 3px #DBEAFE",
      },
    },
  },
  plugins: [],
} satisfies Config;
