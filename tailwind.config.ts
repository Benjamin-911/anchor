import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#FAF7F2",
        surface: "#FFFFFF",
        ink: "#1C1B19",
        muted: "#6B6862",
        line: "#E4DED4",
        primary: {
          DEFAULT: "#0F4C46",
          hover: "#0B3A35",
          tint: "#E6EFED",
        },
        covered: "#2F6B4F",
        shaky: "#8A5A10",
        missed: "#9B3A2E",
        neutralTint: "#F2EFE9",
        coveredTint: "#EAF2ED",
        shakyTint: "#F8EFDF",
        missedTint: "#F8E7E3",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
      },
      borderRadius: {
        card: "16px",
        control: "12px",
      },
      maxWidth: {
        app: "440px",
      },
      minHeight: {
        tap: "44px",
      },
      keyframes: {
        "rise-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "rise-in": "rise-in 220ms ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
