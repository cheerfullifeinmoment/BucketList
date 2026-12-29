import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "Segoe UI Variable Display",
          "-apple-system",
          "Segoe UI",
          "PingFang SC",
          "Microsoft YaHei",
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "Iowan Old Style",
          "Palatino Linotype",
          "Palatino",
          "Book Antiqua",
          "Georgia",
          "Noto Serif SC",
          "Source Han Serif SC",
          "Songti SC",
          "STSong",
          "SimSun",
          "serif",
        ],
      },
      colors: {
        paper: {
          DEFAULT: "rgb(var(--paper) / <alpha-value>)",
          card: "rgb(var(--paper-raised) / <alpha-value>)",
          deep: "rgb(var(--paper-deep) / <alpha-value>)",
          line: "rgb(var(--line) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--ink) / <alpha-value>)",
          soft: "rgb(var(--ink-soft) / <alpha-value>)",
          faint: "rgb(var(--ink-faint) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          strong: "rgb(var(--accent-strong) / <alpha-value>)",
          soft: "rgb(var(--accent-soft) / <alpha-value>)",
        },
        "on-accent": "rgb(var(--on-accent) / <alpha-value>)",
        moss: {
          DEFAULT: "rgb(var(--moss) / <alpha-value>)",
          soft: "rgb(var(--moss-soft) / <alpha-value>)",
        },
      },
      boxShadow: {
        paper: "0 22px 48px -32px rgba(52, 39, 25, 0.32), 0 2px 4px rgba(52, 39, 25, 0.06)",
        "paper-lg": "0 36px 70px -38px rgba(52, 39, 25, 0.42), 0 5px 12px rgba(52, 39, 25, 0.08)",
        print: "0 18px 32px -18px rgba(52, 39, 25, 0.35)",
        modal: "0 40px 100px -40px rgba(20, 14, 8, 0.55)",
      },
    },
  },
  plugins: [],
} satisfies Config;
