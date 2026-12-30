/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        clinic: {
          50: "#effaf7", 100: "#d8f3eb", 500: "#159879",
          600: "#0f8068", 700: "#0c6655", 900: "#103b37",
        },
        ink: "#172b2b",
        canvas: "#f5f8f7",
      },
      boxShadow: {
        soft: "0 8px 28px rgba(18, 49, 44, .06)",
      },
    },
  },
  plugins: [],
};
