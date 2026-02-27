module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 2s infinite',
        'float-slow': 'float 9s ease-in-out 1s infinite',
        'shimmer': 'shimmer 2.2s linear infinite',
        'glow-pulse': 'glowPulse 2.5s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-up-sm': 'slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.4s ease-out',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'spin-slow': 'spin 12s linear infinite',
        'gradient-x': 'gradientX 4s ease infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '33%': { transform: 'translateY(-12px) rotate(1deg)' },
          '66%': { transform: 'translateY(-6px) rotate(-0.5deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        glowPulse: {
          '0%': { boxShadow: '0 0 5px rgba(194, 107, 56, 0.15), 0 0 20px rgba(194, 107, 56, 0.05)' },
          '100%': { boxShadow: '0 0 20px rgba(194, 107, 56, 0.35), 0 0 60px rgba(194, 107, 56, 0.1)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.85)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        gradientX: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      backgroundSize: {
        '300%': '300%',
      },
    }
  },
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        caramellatte: {
          'primary': '#C26B38',
          'primary-content': '#fff8f0',
          'secondary': '#D4936A',
          'secondary-content': '#2c1a0e',
          'accent': '#E8A84C',
          'accent-content': '#2c1a0e',
          'neutral': '#8B6049',
          'neutral-content': '#FDF8F3',
          'base-100': '#FDF8F3',
          'base-200': '#F5EDE0',
          'base-300': '#EAD9C5',
          'base-content': '#2c1a0e',
          'info': '#60a5fa',
          'success': '#34d399',
          'warning': '#fbbf24',
          'error': '#f87272'
        }
      },
      {
        coffee: {
          'primary': '#D4936A',
          'primary-content': '#120800',
          'secondary': '#A07040',
          'secondary-content': '#FDF8F3',
          'accent': '#E8B86A',
          'accent-content': '#1A0F07',
          'neutral': '#3D2B1F',
          'neutral-content': '#F5E6D3',
          'base-100': '#180E06',
          'base-200': '#20130A',
          'base-300': '#2C190E',
          'base-content': '#F0E0CC',
          'info': '#60a5fa',
          'success': '#34d399',
          'warning': '#fbbf24',
          'error': '#f87272'
        }
      }
    ]
  }
}
