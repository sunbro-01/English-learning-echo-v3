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
        ink: "#1f2937",
        sand: "#f7f1e8",
        peach: "#ffc9a6",
        leaf: "#5f7a61",
        ocean: "#275d7f",
        accent: "#ff7a59",
      },
      boxShadow: {
        card: "0 18px 40px rgba(28, 45, 67, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
