import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14213d',
        muted: '#60708f',
        line: 'rgba(20, 33, 61, 0.08)',
        surface: '#ffffff',
        page: '#f4f6fb',
        brand: '#1b5cff',
        accent: '#35a889',
      },
      borderRadius: {
        xl2: '20px',
        xl3: '24px',
      },
      boxShadow: {
        soft: '0 18px 40px rgba(20, 33, 61, 0.06)',
      },
      fontFamily: {
        sans: ['Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config
