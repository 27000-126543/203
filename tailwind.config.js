/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        "space-bg": "#0A0E1A",
        "space-card": "#111827",
        "accent-orange": "#FF6B35",
        "info-blue": "#00D4FF",
        "warning-yellow": "#FFD93D",
        "warning-orange": "#FF8C42",
        "warning-red": "#FF4757",
        "success-green": "#2ED573",
      },
      fontFamily: {
        rajdhani: ["Rajdhani", "sans-serif"],
        orbitron: ["Orbitron", "monospace"],
      },
      keyframes: {
        "border-pulse": {
          "0%, 100%": { borderColor: "rgba(255, 71, 87, 0.4)" },
          "50%": { borderColor: "rgba(255, 71, 87, 1)" },
        },
      },
      animation: {
        "border-pulse": "border-pulse 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
