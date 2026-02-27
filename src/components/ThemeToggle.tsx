import React, { useEffect, useState } from 'react'

const LIGHT = 'caramellatte'
const DARK = 'coffee'

function getInitialTheme(): 'caramellatte' | 'coffee' {
  try {
    const stored = localStorage.getItem('booklyst:theme')
    if (stored === DARK || stored === LIGHT) return stored as 'caramellatte' | 'coffee'
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return DARK
  } catch {}
  return LIGHT
}

function applyTheme(theme: 'caramellatte' | 'coffee') {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  // Smooth color transition on theme switch
  root.style.transition = 'background-color 0.4s ease, color 0.4s ease'
  if (theme === DARK) root.classList.add('dark')
  else root.classList.remove('dark')
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === DARK ? '#180E06' : '#FDF8F3')
  try { localStorage.setItem('booklyst:theme', theme) } catch {}
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<'caramellatte' | 'coffee'>(getInitialTheme)
  const [animating, setAnimating] = useState(false)

  useEffect(() => { applyTheme(theme) }, [theme])

  const isDark = theme === DARK
  const toggle = () => {
    setAnimating(true)
    setTheme(isDark ? LIGHT : DARK)
    setTimeout(() => setAnimating(false), 500)
  }

  return (
    <button
      onClick={toggle}
      className="relative w-14 h-7 rounded-full transition-all duration-400 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:outline-none flex-shrink-0 overflow-hidden"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, #1a0f07, #2C190E)'
          : 'linear-gradient(135deg, #F5EDE0, #EAD9C5)',
        boxShadow: isDark
          ? 'inset 0 1px 3px rgba(0,0,0,0.4), 0 0 10px rgba(212,147,106,0.15)'
          : 'inset 0 1px 3px rgba(0,0,0,0.1), 0 0 10px rgba(194,107,56,0.1)',
      }}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {/* Track icons */}
      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[11px] select-none" aria-hidden>☀️</span>
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] select-none" aria-hidden>🌙</span>

      {/* Sliding thumb */}
      <span
        className={`absolute top-0.5 w-6 h-6 rounded-full shadow-md transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center justify-center text-xs
          ${isDark ? 'translate-x-7' : 'translate-x-0.5'}`}
        style={{
          background: isDark
            ? 'linear-gradient(135deg, #D4936A, #A07040)'
            : 'linear-gradient(135deg, #E8A84C, #C26B38)',
        }}
        aria-hidden
      >
        <span className={`transition-transform duration-300 ${animating ? 'scale-110' : 'scale-100'}`}>
          {isDark ? '🌙' : '☀️'}
        </span>
      </span>
    </button>
  )
}
