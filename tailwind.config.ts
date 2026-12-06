import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        crm: {
          canvas: 'rgb(var(--crm-canvas) / <alpha-value>)',
          panel: 'rgb(var(--crm-panel) / <alpha-value>)',
          soft: 'rgb(var(--crm-soft) / <alpha-value>)',
          line: 'rgb(var(--crm-line) / <alpha-value>)',
          ink: 'rgb(var(--crm-ink) / <alpha-value>)',
          muted: 'rgb(var(--crm-muted) / <alpha-value>)',
          accent: 'rgb(var(--crm-accent) / <alpha-value>)',
          action: 'rgb(var(--crm-action) / <alpha-value>)',
          'action-hover': 'rgb(var(--crm-action-hover) / <alpha-value>)',
          danger: 'rgb(var(--crm-danger) / <alpha-value>)',
          warning: 'rgb(var(--crm-warning) / <alpha-value>)',
          info: 'rgb(var(--crm-info) / <alpha-value>)',
          analysis: 'rgb(var(--crm-analysis) / <alpha-value>)',
          'analysis-panel': 'rgb(var(--crm-analysis-panel) / <alpha-value>)',
        },
        cq: {
          green:  '#6FB04A',
          brown:  '#6E3F22',
          sage:   '#C0D1C6',
          yellow: '#FDC829',
          blue:   '#006994',
          beige:  '#F5F5DC',
        },
      },
      fontFamily: {
        sans:  ['var(--font-inter)', 'sans-serif'],
        bebas: ['var(--font-bebas)', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
