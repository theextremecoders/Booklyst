import React, { useRef, useState } from 'react'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/solid'

type Props = {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  compact?: boolean
}

export default function SearchBar({ value, onChange, placeholder = 'Search books, authors, ISBN…', compact = false }: Props) {
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  if (compact) {
    return (
      <div className={`relative w-full transition-all duration-200 rounded-xl search-glow ${focused ? 'ring-1 ring-primary/40' : ''}`}>
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-base-content/40 pointer-events-none" />
        <input
          ref={inputRef}
          aria-label="Filter library"
          className="w-full pl-8 pr-8 py-2 text-sm rounded-xl bg-base-200/70 border border-base-300/50 focus:outline-none focus:border-primary/40 placeholder:text-base-content/35 transition-all"
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {value && (
          <button
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center rounded-full bg-base-content/15 hover:bg-base-content/25 transition-colors"
            onClick={() => { onChange(''); inputRef.current?.focus() }}
            aria-label="Clear search"
          >
            <XMarkIcon className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        className={`relative flex items-center rounded-2xl border transition-all duration-300 search-glow overflow-hidden
          ${focused
            ? 'border-primary/50 bg-base-100 shadow-lg'
            : 'border-base-300/60 bg-base-100/80 shadow-md hover:shadow-lg hover:border-base-300'
          }`}
      >
        <MagnifyingGlassIcon
          className={`absolute left-4 w-5 h-5 pointer-events-none transition-colors duration-200
            ${focused ? 'text-primary' : 'text-base-content/40'}`}
        />

        <input
          ref={inputRef}
          aria-label="Search books"
          className="flex-1 bg-transparent pl-12 pr-4 py-4 text-base placeholder:text-base-content/35 focus:outline-none text-base-content"
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={e => e.key === 'Escape' && onChange('')}
        />

        {value && (
          <button
            className="mr-2 flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-base-200 hover:bg-base-300 transition-colors"
            onClick={() => { onChange(''); inputRef.current?.focus() }}
            aria-label="Clear search"
          >
            <XMarkIcon className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          className="m-2 flex-shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-95"
          style={{ background: 'linear-gradient(135deg, #C26B38, #E8A84C)' }}
          onClick={() => onChange(value)}
          aria-label="Search"
        >
          Search
        </button>
      </div>

      {/* Hint pills */}
      {!value && !focused && (
        <div className="flex flex-wrap justify-center gap-2 mt-3">
          {['Dune', 'J.K. Rowling', 'Fantasy', 'Self-help'].map(hint => (
            <button
              key={hint}
              className="px-3 py-1 rounded-full text-xs bg-base-200/70 border border-base-300/40 text-base-content/60 hover:text-base-content hover:bg-base-200 transition-all duration-150"
              onClick={() => onChange(hint)}
            >
              {hint}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

