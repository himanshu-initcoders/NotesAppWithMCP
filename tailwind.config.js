/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
        display: ["var(--font-display)", "serif"],
      },
      colors: {
        ink: {
          50: "#f7f3ee",
          100: "#ede4d6",
          200: "#d9c9b0",
          300: "#c4aa87",
          400: "#b08d64",
          500: "#9b7248",
          600: "#7d5a38",
          700: "#61432b",
          800: "#452f1e",
          900: "#2a1c11",
          950: "#150d07",
        },
        parchment: {
          50: "#fefcf8",
          100: "#fdf7ed",
          200: "#faeedd",
          300: "#f5e0c4",
          400: "#edcda6",
          500: "#e3b785",
          600: "#d49a62",
          700: "#b87d47",
          800: "#93623a",
          900: "#724e30",
        },
        sage: {
          50: "#f4f7f2",
          100: "#e6ede3",
          200: "#ccdbc6",
          300: "#a8c29e",
          400: "#7fa374",
          500: "#5e8553",
          600: "#496942",
          700: "#3b5435",
          800: "#30432b",
          900: "#283824",
        },
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "slide-in": "slideIn 0.3s ease-out",
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideIn: {
          "0%": { transform: "translateX(-20px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      backgroundImage: {
        "paper-texture": "url('/paper-texture.svg')",
        "dot-grid":
          "radial-gradient(circle, #c4aa87 1px, transparent 1px)",
      },
      backgroundSize: {
        "dot-sm": "20px 20px",
      },
      boxShadow: {
        paper: "0 1px 3px rgba(42,28,17,0.08), 0 4px 16px rgba(42,28,17,0.06)",
        "paper-lg":
          "0 4px 6px rgba(42,28,17,0.07), 0 10px 40px rgba(42,28,17,0.12)",
        "paper-xl":
          "0 20px 60px rgba(42,28,17,0.15), 0 4px 6px rgba(42,28,17,0.05)",
        inset: "inset 0 2px 4px rgba(42,28,17,0.06)",
      },
    },
  },
  plugins: [],
};
