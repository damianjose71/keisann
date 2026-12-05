/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFF5F7",
        card: "#FFFFFF",
        foreground: "#2d2428",
        secondary: "#6e5a63",
        border: "#E4E4E7",
        surface: "#FFF5F7",
        pink: {
          50: "#FFF5F7",
          100: "#FCE7F3",
          200: "#F472B6",
          300: "#EC4899",
          400: "#DB2777",
          500: "#EC4899",
          600: "#DB2777",
          700: "#C2185B",
          800: "#AD1457",
          900: "#881337",
        },
        blue: {
          50: "#EFF6FF",
          200: "#BFDBFE",
          600: "#2563EB",
          700: "#1D4ED8",
        },
        green: {
          50: "#F0FDF4",
          200: "#86EFAC",
          600: "#22C55E",
          700: "#16A34A",
        },
        orange: {
          50: "#FFF7ED",
          200: "#FDAFAC",
          600: "#EA580C",
          700: "#C2410C",
        },
      },
      borderRadius: {
        xl: "1rem",
        lg: "0.5rem",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  darkMode: "class",
  plugins: [],
};