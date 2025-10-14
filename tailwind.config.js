/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe', 
          500: '#0b5cff',
          600: '#0043cc',
          700: '#1d4ed8',
        },
        secondary: {
          50: '#fff7ed',
          100: '#ffedd5',
          500: '#ff6b35',
          600: '#e5522b',
          700: '#c2410c',
        },
        ai: {
          50: '#f3f0ff',
          100: '#ede9fe',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
        }
      },
      fontFamily: {
        // Add custom fonts here if needed
      },
    },
  },
  plugins: [],
}

