/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Lora"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        studio: {
          app: '#141413',
          sidebar: '#0f0f0e',
          surface: '#1c1c1a',
          elevated: '#252522',
          hover: '#2e2e2a',
          border: 'rgba(255, 255, 255, 0.08)',
          'border-strong': 'rgba(255, 255, 255, 0.15)',
          text: '#f3f1ec',
          muted: '#a8a39b',
          subtle: '#6f6a63',
          accent: '#d97757',
          'accent-hover': '#e38768',
        },
      },
    },
  },
  plugins: [],
};
