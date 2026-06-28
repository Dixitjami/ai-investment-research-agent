/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#080b12",
        panel: "rgba(15, 23, 42, 0.68)",
        mint: "#31d0aa",
        gold: "#f4c95d",
        coral: "#ff6b6b"
      },
      boxShadow: {
        glow: "0 24px 90px rgba(49, 208, 170, 0.16)"
      }
    }
  },
  plugins: []
};
