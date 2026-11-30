import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#efeae1",
        card: "#fffcf7",
        ink: "#1a2e32",
        muted: "#3e5559",
        line: "rgba(20, 52, 58, 0.10)",
        tide: {
          950: "#10292d",
          900: "#14343a",
          700: "#1f5c57",
          500: "#1f7a72",
        },
        ochre: "#c96a2b",
        good: "#2c8c62",
        soon: "#b47b14",
        late: "#c4533a",
        block: "#3d6f9a",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(255,255,255,0.7) inset, 0 16px 40px rgba(20, 40, 40, 0.06)",
      },
      borderRadius: {
        card: "20px",
      },
    },
  },
  plugins: [],
};

export default config;
