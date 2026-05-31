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
        meter: {
          black: '#0a0a0a',
          dark: '#111111',
          surface: '#1a1a1a',
          border: '#2a2a2a',
          green: '#00ff88',
          'green-dim': '#00cc6a',
          'green-glow': 'rgba(0,255,136,0.15)',
          'green-muted': 'rgba(0,255,136,0.08)',
          text: '#e0e0e0',
          'text-dim': '#888888',
          'lcd-bg': '#0d1a0d',
          'lcd-text': '#00ff88',
          red: '#ff4444',
          amber: '#ffaa00',
          cyan: '#00e5ff',
        },
        // Keep brand alias for backwards compat during transition
        brand: {
          50: '#0d2618',
          100: '#0a3d1f',
          500: '#00ff88',
          600: '#00cc6a',
          700: '#009e52',
        },
        dark: {
          bg: '#0a0a0a',
          card: '#111111',
          border: '#2a2a2a',
          hover: '#1a1a1a',
        }
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        lcd: ['Share Tech Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'lcd-flicker': 'lcdFlicker 3s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'particle-rise': 'particleRise 4s linear infinite',
        'meter-scan': 'meterScan 2s linear infinite',
        'border-glow': 'borderGlow 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(0,255,136,0.2), 0 0 30px rgba(0,255,136,0.1)' },
          '50%': { boxShadow: '0 0 25px rgba(0,255,136,0.4), 0 0 50px rgba(0,255,136,0.2)' },
        },
        lcdFlicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.92' },
          '52%': { opacity: '1' },
          '80%': { opacity: '0.95' },
          '82%': { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        particleRise: {
          '0%': { transform: 'translateY(100vh) scale(0)', opacity: '0' },
          '10%': { opacity: '1' },
          '90%': { opacity: '1' },
          '100%': { transform: 'translateY(-10vh) scale(1)', opacity: '0' },
        },
        meterScan: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        borderGlow: {
          '0%, 100%': { borderColor: 'rgba(0,255,136,0.3)' },
          '50%': { borderColor: 'rgba(0,255,136,0.6)' },
        },
      }
    },
  },
  plugins: [],
}
