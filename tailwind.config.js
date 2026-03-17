/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#111827',
          dark: '#111827',
          light: '#1F2937',
        },
        mint: {
          DEFAULT: '#2EFFA1',
          light: '#5AFFB8',
          dark: '#1BE080',
        },
        orange: {
          DEFAULT: '#2EFFA1',
          light: '#5AFFB8',
          dark: '#1BE080',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
