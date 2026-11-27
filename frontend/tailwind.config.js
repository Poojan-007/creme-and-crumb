/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FFF5E8",
        espresso: "#38251D",
        terracotta: {
          DEFAULT: "#D96843",
          dark: "#C05830",
          light: "#E8906F",
        },
        butter: "#F5CB70",
        sage: "#A8B995",
        strawberry: "#EFA9A0",
        surface: "#FFFCF7",
        muted: "#82736A",
        border: "#E8DCCF",
        success: "#2F9E5C",
        warning: "#B9770E",
        error: "#C9402E",
      },
      fontFamily: {
        sans: ["Manrope", "Nunito Sans", "system-ui", "sans-serif"],
        serif: ["DM Serif Display", "Georgia", "serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
        card: "1rem",
        pill: "999px",
      },
      boxShadow: {
        soft: "0 2px 8px rgba(56, 37, 29, 0.06), 0 1px 2px rgba(56, 37, 29, 0.04)",
        card: "0 4px 16px rgba(56, 37, 29, 0.08)",
        pop: "0 8px 28px rgba(56, 37, 29, 0.14)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: 0, transform: "translateY(8px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        "pop-in": {
          "0%": { opacity: 0, transform: "scale(0.92)" },
          "100%": { opacity: 1, transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-468px 0" },
          "100%": { backgroundPosition: "468px 0" },
        },
        "steam-rise": {
          "0%": { transform: "translateY(0) scale(1)", opacity: 0.5 },
          "50%": { transform: "translateY(-6px) scale(1.05)", opacity: 0.9 },
          "100%": { transform: "translateY(-12px) scale(1)", opacity: 0 },
        },
        "bounce-in": {
          "0%": { opacity: 0, transform: "scale(0.7) translateY(10px)" },
          "60%": { opacity: 1, transform: "scale(1.03) translateY(-2px)" },
          "100%": { opacity: 1, transform: "scale(1) translateY(0)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(2%, -4%) scale(1.06)" },
        },
        "float-slow-reverse": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(-3%, 3%) scale(1.04)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s ease-out both",
        "pop-in": "pop-in 0.25s cubic-bezier(0.34,1.56,0.64,1) both",
        shimmer: "shimmer 1.6s linear infinite",
        "steam-rise": "steam-rise 2.2s ease-in-out infinite",
        "bounce-in": "bounce-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both",
        "float-slow": "float-slow 14s ease-in-out infinite",
        "float-slow-reverse": "float-slow-reverse 18s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
