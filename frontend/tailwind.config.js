/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Cairo', 'sans-serif'] },
      colors: { primary: '#4f46e5', secondary: '#10b981', danger: '#f43f5e', dark: '#1e293b' }
    }
  },
  plugins: [],
}
