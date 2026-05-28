/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0b0e14',
          card: '#161b22',
          border: '#21262d',
          text: '#c9d1d9',
          muted: '#8b949e',
        },
        brand: {
          green: '#10b981', // emerald-500
          teal: '#14b8a6', // teal-500
          indigo: '#6366f1', // indigo-500
          pink: '#ec4899', // pink-500
        }
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'ring-slow': 'ring 2s ease-in-out infinite',
        'bounce-slow': 'bounce 2s infinite',
      },
      keyframes: {
        ring: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'rotate(10deg)' },
          '20%, 40%, 60%, 80%': { transform: 'rotate(-10deg)' },
        }
      }
    },
  },
  plugins: [],
}
