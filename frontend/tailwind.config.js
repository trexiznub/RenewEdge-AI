const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: v('navy'), panel: v('panel'), panel2: v('panel2'),
        ink: v('ink'), muted: v('muted'), faint: v('faint'), line: v('line'),
        brand: '#00AEEF', emerald: '#00C853', warn: '#FF8A34', danger: '#FF5A5A', amber: '#FFC107',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      animation: { glow: 'glow 2.8s ease-in-out infinite', float: 'float 6s ease-in-out infinite' },
      keyframes: { float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } } },
      boxShadow: { glow: '0 0 30px -6px rgba(0,174,239,.55)', card: '0 20px 60px -25px rgba(0,0,0,.6)' },
    },
  },
  plugins: [],
}
