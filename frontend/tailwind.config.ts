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
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#00C853", // Cricket green
          dark: "#00E676",
        },
        accent: {
          DEFAULT: "#FFD600", // Golden yellow
          dark: "#FFFF00",
        }
      },
    },
  },
  plugins: [],
};
export default config;
