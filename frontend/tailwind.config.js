/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#e8f9f5",
          100: "#ccf0e9",
          200: "#9be1d4",
          300: "#6ad1bf",
          400: "#39c2aa",
          500: "#11a98f",
          600: "#0f8571",
          700: "#0c6455",
          800: "#093f39",
          900: "#061f1d"
        }
      },
      boxShadow: {
        glow: "0 20px 60px rgba(17, 169, 143, 0.25)"
      }
    }
  },
  plugins: []
};

