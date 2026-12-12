import type { Config } from "tailwindcss";

const v = (n: string) => `var(--${n})`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surf: v("surf"), ink: v("ink"), mute: v("mute"), line: v("line"),
        blue: v("blue"), bluet: v("bluet"), onblue: v("onblue"), sign: "#f5b700",
        ok: v("ok"), okt: v("okt"), warn: v("warn"), warnt: v("warnt"), car: v("car"),
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "Segoe UI", "Arial", "sans-serif"],
        head: ["var(--font-jakarta)", "Segoe UI", "Arial", "sans-serif"],
        body: ["var(--font-jakarta)", "Segoe UI", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
