import React from 'react'

type Props = {
  size?: number
  className?: string
  'aria-label'?: string
}

export default function LoadingSpinner({ size = 18, className = '', 'aria-label': ariaLabel = 'Loading' }: Props) {
  return (
    <span className={`inline-flex items-center ml-3 ${className}`} role="status" aria-live="polite">
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className="animate-spin text-primary"
        aria-hidden="true"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
      <span className="sr-only">{ariaLabel}</span>
    </span>
  )
}
