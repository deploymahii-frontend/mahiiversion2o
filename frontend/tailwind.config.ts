import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF6B35',
          orangeHover: '#E85622',
          navy: '#101828',
          navySoft: '#1D2939',
          obsidian: '#081028',
          panel: '#0B1739',
          indigo: '#6366F1',
          emerald: '#10B981',
        },
      },
      fontFamily: {
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
