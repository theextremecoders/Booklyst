import React, { useEffect, useRef, useState } from 'react'
import ThemeToggle from './ThemeToggle'
import { HeartIcon, CheckCircleIcon, BookOpenIcon, Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid'

type Page = 'home' | 'library' | 'book'

type Props = {
  wishlistCount: number
  readCount: number
  currentPage?: Page
  onNavigate?: (p: Page) => void
  onNavigateLibrary?: (tab: 'wishlist' | 'read') => void
}

export default function Header({ wishlistCount, readCount, currentPage = 'home', onNavigate, onNavigateLibrary }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const prevWishlist = useRef(wishlistCount)
  const prevRead = useRef(readCount)
  const [wishlistPop, setWishlistPop] = useState(false)
  const [readPop, setReadPop] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Badge pop animation on count change
  useEffect(() => {
    if (wishlistCount !== prevWishlist.current) {
      prevWishlist.current = wishlistCount
      setWishlistPop(true)
      setTimeout(() => setWishlistPop(false), 450)
    }
  }, [wishlistCount])
  useEffect(() => {
    if (readCount !== prevRead.current) {
      prevRead.current = readCount
      setReadPop(true)
      setTimeout(() => setReadPop(false), 450)
    }
  }, [readCount])

  const navTo = (p: Page) => { onNavigate?.(p); setMobileOpen(false) }

  return (
    <>
      <header
        className={`w-full sticky top-0 z-30 transition-all duration-300 ${
          scrolled
            ? 'bg-base-100/80 backdrop-blur-xl shadow-[0_1px_24px_rgba(0,0,0,0.08)] border-b border-base-content/8'
            : 'bg-base-100/60 backdrop-blur-md border-b border-base-content/5'
        }`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2">

          {/* ── Logo ── */}
          <button
            className="flex items-center gap-2.5 rounded-xl hover:bg-base-200/70 active:bg-base-200 transition-all px-2 py-1.5 -ml-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 group"
            onClick={() => navTo('home')}
            aria-label="Go to home"
          >
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm transition-transform group-hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #C26B38, #E8A84C)' }}>
              <BookOpenIcon className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0 text-left">
              <div className="font-serif font-bold text-sm sm:text-base leading-tight tracking-tight">Booklyst</div>
              <div className="text-[10px] text-base-content/50 hidden sm:block leading-none mt-0.5">Your reading universe</div>
            </div>
          </button>

          {/* ── Desktop nav ── */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            <NavLink active={currentPage === 'home'} onClick={() => navTo('home')}>Discover</NavLink>
            <NavLink active={currentPage === 'library'} onClick={() => navTo('library')}>Library</NavLink>
          </nav>

          {/* ── Right actions ── */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">

            {/* Wishlist badge */}
            <button
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 border
                ${wishlistCount > 0
                  ? 'bg-primary/10 border-primary/25 text-primary hover:bg-primary/15'
                  : 'bg-base-200/60 border-base-300/40 text-base-content/60 hover:bg-base-200'
                }`}
              onClick={() => { onNavigateLibrary?.('wishlist'); navTo('library') }}
              aria-label={`Wishlist: ${wishlistCount} books`}
            >
              {wishlistCount > 0
                ? <HeartSolid className="w-3.5 h-3.5 flex-shrink-0" />
                : <HeartIcon className="w-3.5 h-3.5 flex-shrink-0" />
              }
              <span className="hidden sm:inline">Wishlist</span>
              <span className={`font-bold tabular-nums ${wishlistPop ? 'badge-pop' : ''}`}>{wishlistCount}</span>
            </button>

            {/* Read badge */}
            <button
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 border
                ${readCount > 0
                  ? 'bg-success/10 border-success/25 text-success hover:bg-success/15'
                  : 'bg-base-200/60 border-base-300/40 text-base-content/60 hover:bg-base-200'
                }`}
              onClick={() => { onNavigateLibrary?.('read'); navTo('library') }}
              aria-label={`Read: ${readCount} books`}
            >
              <CheckCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="hidden sm:inline">Read</span>
              <span className={`font-bold tabular-nums ${readPop ? 'badge-pop' : ''}`}>{readCount}</span>
            </button>

            <ThemeToggle />

            {/* Mobile hamburger */}
            <button
              className="md:hidden btn btn-ghost btn-sm btn-square"
              onClick={() => setMobileOpen(v => !v)}
              aria-label="Menu"
            >
              {mobileOpen ? <XMarkIcon className="w-5 h-5" /> : <Bars3Icon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-20 pt-14" onClick={() => setMobileOpen(false)}>
          <div
            className="absolute top-14 left-0 right-0 bg-base-100/95 backdrop-blur-xl border-b border-base-content/10 shadow-xl animate-slide-up-sm"
            onClick={e => e.stopPropagation()}
          >
            <nav className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-1" aria-label="Mobile navigation">
              <MobileNavLink active={currentPage === 'home'} onClick={() => navTo('home')}>
                <BookOpenIcon className="w-4 h-4" />Discover
              </MobileNavLink>
              <MobileNavLink active={currentPage === 'library'} onClick={() => navTo('library')}>
                <HeartIcon className="w-4 h-4" />Library
              </MobileNavLink>
            </nav>
          </div>
        </div>
      )}
    </>
  )
}

function NavLink({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50
        ${active
          ? 'text-primary bg-primary/10'
          : 'text-base-content/70 hover:text-base-content hover:bg-base-200/70'
        }`}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
    >
      {children}
      {active && (
        <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full"
          style={{ background: 'linear-gradient(90deg, #C26B38, #E8A84C)' }} />
      )}
    </button>
  )
}

function MobileNavLink({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150
        ${active ? 'bg-primary/10 text-primary' : 'text-base-content/80 hover:bg-base-200/70'}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
