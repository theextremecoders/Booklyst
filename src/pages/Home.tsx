import React, { useEffect, useRef, useState } from 'react'
import SearchBar from '../components/SearchBar'
import BookCard from '../components/BookCard'
import AnimatedBackground from '../components/AnimatedBackground'
import LoadingSpinner from '../components/LoadingSpinner'
import FeaturesSection from '../components/FeaturesSection'
import { searchBooks, getTrending } from '../lib/openLibrary'
import type { Book } from '../types'
import {
  BookOpenIcon, SparklesIcon, RocketLaunchIcon, MagnifyingGlassIcon,
  HeartIcon, ClockIcon, BriefcaseIcon, UserIcon, SunIcon,
  CalendarDaysIcon, ArrowPathIcon, FireIcon,
} from '@heroicons/react/24/outline'

type Props = {
  wishlistIds: string[]
  readIds: string[]
  onToggleWishlist: (id: string) => void
  onToggleRead: (id: string) => void
  onOpenBook?: (id: string) => void
}

const CATEGORIES = [
  { key: 'fiction',  label: 'Fiction',    query: 'fiction',          Icon: BookOpenIcon        },
  { key: 'fantasy',  label: 'Fantasy',    query: 'fantasy',          Icon: SparklesIcon        },
  { key: 'scifi',    label: 'Sci-Fi',     query: 'science fiction',  Icon: RocketLaunchIcon    },
  { key: 'mystery',  label: 'Mystery',    query: 'mystery',          Icon: MagnifyingGlassIcon },
  { key: 'romance',  label: 'Romance',    query: 'romance',          Icon: HeartIcon           },
  { key: 'history',  label: 'History',    query: 'history',          Icon: ClockIcon           },
  { key: 'business', label: 'Business',   query: 'business',         Icon: BriefcaseIcon       },
  { key: 'selfhelp', label: 'Self-Help',  query: 'self help',        Icon: UserIcon            },
]

const CAT_GRADIENTS: Record<string,string> = {
  fiction:  'linear-gradient(135deg,#C26B38,#E8A84C)',
  fantasy:  'linear-gradient(135deg,#7C3AED,#9333EA)',
  scifi:    'linear-gradient(135deg,#2563EB,#0891B2)',
  mystery:  'linear-gradient(135deg,#475569,#334155)',
  romance:  'linear-gradient(135deg,#EC4899,#F43F5E)',
  history:  'linear-gradient(135deg,#CA8A04,#B45309)',
  business: 'linear-gradient(135deg,#059669,#0D9488)',
  selfhelp: 'linear-gradient(135deg,#4F46E5,#2563EB)',
}

function SectionSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl overflow-hidden">
          <div className="skeleton h-[16rem] w-full" style={{ animationDelay: `${i * 80}ms` }} />
          <div className="bg-base-100 border-t border-base-content/6 p-3 space-y-2">
            <div className="skeleton h-3.5 w-3/4 rounded" />
            <div className="skeleton h-2.5 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}

function SectionHeader({ title, subtitle, icon: Icon, extra }: {
  title: React.ReactNode; subtitle?: string; icon?: React.ElementType; extra?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,rgba(194,107,56,.14),rgba(232,168,76,.08))' }}>
            <Icon className="w-5 h-5 text-primary" aria-hidden />
          </div>
        )}
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-base-content/50 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {extra}
    </div>
  )
}

export default function Home({ wishlistIds, readIds, onToggleWishlist, onToggleRead, onOpenBook }: Props) {
  const [query, setQuery] = useState('')
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [trending, setTrending] = useState<Book[]>([])
  const [trendingLoading, setTrendingLoading] = useState(false)
  const [trendingError, setTrendingError] = useState<string | null>(null)
  const [trendingPeriod, setTrendingPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily')

  const PAGE_SIZE = 12
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [categoryResults, setCategoryResults] = useState<Book[]>([])
  const [categoryLoading, setCategoryLoading] = useState(false)
  const [categoryLoadingMore, setCategoryLoadingMore] = useState(false)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [categoryPage, setCategoryPage] = useState(1)
  const [categoryHasMore, setCategoryHasMore] = useState(false)
  const categoryRequestIdRef = useRef(0)

  const [randomBooks, setRandomBooks] = useState<Book[]>([])
  const [randomLoading, setRandomLoading] = useState(false)
  const [randomError, setRandomError] = useState<string | null>(null)
  const randomRequestIdRef = useRef(0)
  const randomSectionRef = useRef<HTMLElement>(null)
  const [randomSectionVisible, setRandomSectionVisible] = useState(false)

  // Trending
  useEffect(() => {
    const load = async () => {
      setTrendingLoading(true); setTrendingError(null)
      try { setTrending(await getTrending(trendingPeriod, 12)) }
      catch (e: any) { setTrendingError(e.message) }
      finally { setTrendingLoading(false) }
    }
    load()
  }, [trendingPeriod])

  // Search
  useEffect(() => {
    const t = setTimeout(() => {
      if (!query) { setError(null); setBooks([]); return }
      setLoading(true); setError(null)
      searchBooks(query, 24)
        .then(setBooks).catch((e: any) => setError(e.message))
        .finally(() => setLoading(false))
    }, 450)
    return () => clearTimeout(t)
  }, [query])

  // Category
  const handleCategoryClick = (cat: { key: string; query: string }) => {
    if (activeCategory === cat.key) { setActiveCategory(null); setCategoryResults([]); setCategoryError(null); return }
    setActiveCategory(cat.key)
  }

  useEffect(() => {
    if (!activeCategory) return
    const cat = CATEGORIES.find(c => c.key === activeCategory)
    if (!cat) return
    const requestId = ++categoryRequestIdRef.current
    setCategoryPage(1); setCategoryLoading(true); setCategoryError(null)
    ;(async () => {
      try {
        let res: Book[] = []
        for (let i = 0; i < 2; i++) {
          try { res = await searchBooks(cat.query, PAGE_SIZE, 1); break }
          catch { if (i === 1) throw new Error('Failed to load') }
        }
        if (requestId !== categoryRequestIdRef.current) return
        setCategoryResults(res); setCategoryHasMore(res.length === PAGE_SIZE)
      } catch (e: any) {
        if (requestId !== categoryRequestIdRef.current) return
        setCategoryResults([]); setCategoryError(e?.message ?? 'Failed to load')
      } finally {
        if (requestId === categoryRequestIdRef.current) setCategoryLoading(false)
      }
    })()
  }, [activeCategory])

  // Random
  const loadRandomBooks = async () => {
    const requestId = ++randomRequestIdRef.current
    setRandomLoading(true); setRandomError(null)
    try {
      const pool = ['the','a','story','novel','adventure','love','life','history','mystery','science','poetry','art']
      const q = pool[Math.floor(Math.random() * pool.length)]
      const page = Math.floor(Math.random() * 5) + 1
      let res: Book[] = []
      for (let i = 0; i < 2; i++) {
        try { res = await searchBooks(q, 24, page); break }
        catch { if (i === 1) throw new Error('Failed') }
      }
      if (requestId !== randomRequestIdRef.current) return
      const unique = Array.from(new Map(res.map(b => [b.id, b])).values())
      for (let i = unique.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [unique[i], unique[j]] = [unique[j], unique[i]]
      }
      setRandomBooks(unique.slice(0, PAGE_SIZE))
    } catch (e: any) {
      if (requestId !== randomRequestIdRef.current) return
      setRandomError(e.message || 'Failed')
    } finally {
      if (requestId === randomRequestIdRef.current) setRandomLoading(false)
    }
  }

  useEffect(() => {
    if (!randomSectionRef.current) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !randomSectionVisible) { setRandomSectionVisible(true); loadRandomBooks() }
    }, { rootMargin: '100px' })
    obs.observe(randomSectionRef.current)
    return () => obs.disconnect()
  }, [randomSectionVisible])

  const openDetails = (id: string) => {
    if (!id) return
    if (typeof onOpenBook === 'function') { onOpenBook(id); return }
    try {
      const path = id.startsWith('/') ? `/book/${id.slice(1).split('/').map(encodeURIComponent).join('/')}` : `/book/${encodeURIComponent(id)}`
      window.history.pushState({ page: 'book', id }, '', path)
      window.dispatchEvent(new PopStateEvent('popstate', { state: { page: 'book', id } }))
    } catch {}
  }

  const displayBooks = query ? books : trending
  const isQueryLoading = query ? loading : trendingLoading
  const queryError = query ? error : trendingError

  return (
    <main className="max-w-6xl mx-auto px-4 page-enter">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center justify-center text-center py-12 sm:py-0 sm:min-h-[26rem] mb-10 mt-4 rounded-3xl">
        {/* Background layer — overflow-hidden isolated so text is never clipped */}
        <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
          <AnimatedBackground />
          <div className="absolute inset-0 hero-bg" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-base-100/80" />
        </div>

        <div className="relative z-10 w-full max-w-2xl mx-auto px-5 sm:px-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/12 border border-primary/20 text-xs font-semibold text-primary mb-4 sm:mb-5 animate-fade-in flex-wrap justify-center">
            <SparklesIcon className="w-3.5 h-3.5 flex-shrink-0" />
            Millions of books at your fingertips
          </div>
          <h1 className="font-serif text-2xl sm:text-5xl md:text-6xl font-black leading-[1.15] mb-3 sm:mb-4 animate-slide-up" style={{ animationDelay:'0.1s', animationFillMode:'both' }}>
            Discover your{' '}
            <span className="gradient-text">next great read</span>
          </h1>
          <p className="text-sm text-base-content/60 mb-6 sm:mb-8 max-w-sm sm:max-w-lg mx-auto leading-relaxed animate-slide-up" style={{ animationDelay:'0.2s', animationFillMode:'both' }}>
            Search millions of books, save favourites to your wishlist, and build your personal reading history.
          </p>
          <div className="animate-slide-up" style={{ animationDelay:'0.3s', animationFillMode:'both' }}>
            <SearchBar value={query} onChange={setQuery} />
          </div>
        </div>
      </section>

      {/* ── Trending / Results ───────────────────────────────── */}
      <section className="mb-10">
        <SectionHeader
          title={query ? `Results for "${query}"` : 'Trending Now'}
          subtitle={!query ? 'The most-read books this period' : `${books.length} books found`}
          icon={FireIcon}
          extra={
            <div className="flex items-center gap-2 flex-wrap">
              {!query && (
                <div className="flex items-center gap-0.5 bg-base-200/80 rounded-xl p-1" role="group" aria-label="Trending period">
                  {(['daily','weekly','monthly'] as const).map((period, idx) => {
                    const PIcon = [SunIcon, ClockIcon, CalendarDaysIcon][idx]
                    return (
                      <button key={period}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 capitalize
                          ${trendingPeriod === period ? 'bg-base-100 text-primary shadow-sm' : 'text-base-content/55 hover:text-base-content'}`}
                        onClick={() => setTrendingPeriod(period)}
                        aria-pressed={trendingPeriod === period}
                        disabled={trendingLoading}
                      >
                        <PIcon className="w-3 h-3" />{period}
                      </button>
                    )
                  })}
                </div>
              )}
              {query && (
                <button className="px-3 py-1.5 text-xs rounded-lg bg-base-200 hover:bg-base-300 transition-colors"
                  onClick={() => setQuery('')}>Clear</button>
              )}
              {isQueryLoading && <LoadingSpinner />}
            </div>
          }
        />
        {isQueryLoading && <SectionSkeleton count={6} />}
        {queryError && <div className="alert alert-error mb-4">{queryError}</div>}
        {!isQueryLoading && displayBooks.length === 0 && (
          <div className="flex flex-col items-center py-16 text-base-content/40 gap-3">
            <BookOpenIcon className="w-10 h-10 opacity-25" />
            <span className="text-sm">{query ? 'No books matched.' : 'Nothing trending right now.'}</span>
          </div>
        )}
        {!isQueryLoading && displayBooks.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 stagger-children">
            {displayBooks.map(book => (
              <BookCard key={book.id} book={book}
                isWishlisted={wishlistIds.includes(book.id)} isRead={readIds.includes(book.id)}
                onToggleWishlist={onToggleWishlist} onToggleRead={onToggleRead} onOpenDetails={openDetails}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── Browse by Genre ──────────────────────────────────── */}
      <section className="mb-10 rounded-3xl border border-base-content/8 overflow-hidden">
        <div className="px-5 pt-6 pb-5 bg-base-200/25">
          <SectionHeader title="Browse by Genre" subtitle="Explore hand-picked categories" icon={SparklesIcon} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CATEGORIES.map(cat => {
              const isActive = activeCategory === cat.key
              return (
                <button key={cat.key}
                  className={`relative flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-sm font-medium transition-all duration-200 overflow-hidden border
                    ${isActive ? 'text-white border-transparent shadow-lg scale-[1.02]'
                      : 'bg-base-100/70 border-base-content/8 hover:bg-base-100 hover:shadow-sm hover:scale-[1.01] text-base-content/75'}`}
                  onClick={() => handleCategoryClick(cat)}
                  aria-pressed={isActive}
                >
                  {isActive && (
                    <div className="absolute inset-0" style={{ background: CAT_GRADIENTS[cat.key] }} />
                  )}
                  <cat.Icon className={`w-4 h-4 flex-shrink-0 relative z-10 ${isActive ? 'text-white' : 'text-primary'}`} aria-hidden />
                  <span className="truncate relative z-10">{cat.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {activeCategory && (
          <div className="px-5 pb-6 border-t border-base-content/8 pt-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm text-base-content/55">Showing results for</span>
              <span className="font-semibold text-sm text-primary">{CATEGORIES.find(x => x.key === activeCategory)?.label}</span>
              {(categoryLoading || categoryLoadingMore) && <LoadingSpinner />}
            </div>
            {categoryLoading && <SectionSkeleton />}
            {categoryError && categoryResults.length === 0 && <div className="alert alert-error">{categoryError}</div>}
            {!categoryLoading && categoryResults.length > 0 && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 stagger-children">
                  {categoryResults.map(book => (
                    <BookCard key={book.id} book={book}
                      isWishlisted={wishlistIds.includes(book.id)} isRead={readIds.includes(book.id)}
                      onToggleWishlist={onToggleWishlist} onToggleRead={onToggleRead} onOpenDetails={openDetails}
                    />
                  ))}
                </div>
                {categoryHasMore && (
                  <div className="mt-6 text-center">
                    <button
                      className="btn-glow px-6 py-2.5 rounded-xl text-sm font-medium bg-base-200 hover:bg-base-300 border border-base-content/10 transition-all"
                      onClick={async () => {
                        const cat = CATEGORIES.find(c => c.key === activeCategory)
                        if (!cat) return
                        setCategoryLoadingMore(true)
                        try {
                          const nextPage = categoryPage + 1
                          const res = await searchBooks(cat.query, PAGE_SIZE, nextPage)
                          if (cat.key !== activeCategory) return
                          setCategoryResults(prev => [...prev, ...res])
                          setCategoryPage(nextPage)
                          setCategoryHasMore(res.length === PAGE_SIZE)
                        } catch (e: any) {
                          if (categoryResults.length === 0) setCategoryError(e.message)
                        } finally { setCategoryLoadingMore(false) }
                      }}
                      disabled={categoryLoadingMore}
                    >
                      {categoryLoadingMore ? 'Loading…' : 'Load more'}
                    </button>
                  </div>
                )}
              </>
            )}
            {!categoryLoading && categoryResults.length === 0 && !categoryError && (
              <p className="text-sm text-base-content/40">No books found.</p>
            )}
          </div>
        )}
      </section>

      {/* ── Random picks ─────────────────────────────────────── */}
      <section className="mb-10" ref={randomSectionRef}>
        <SectionHeader
          title="Surprise Me"
          subtitle="Serendipitous reading discoveries"
          icon={ArrowPathIcon}
          extra={
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-base-200 hover:bg-base-300 border border-base-content/10 transition-all btn-glow"
              onClick={loadRandomBooks}
              disabled={randomLoading}
            >
              <ArrowPathIcon className={`w-4 h-4 ${randomLoading ? 'animate-spin' : ''}`} />
              {randomLoading ? 'Shuffling…' : 'Shuffle'}
            </button>
          }
        />
        {randomLoading && <SectionSkeleton count={6} />}
        {randomError && randomBooks.length === 0 && <div className="alert alert-error">{randomError}</div>}
        {!randomLoading && randomBooks.length === 0 && !randomError && (
          <div className="flex flex-col items-center py-14 gap-4 bg-base-200/30 rounded-2xl border border-base-content/6">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,rgba(194,107,56,.14),rgba(232,168,76,.08))' }}>
              <ArrowPathIcon className="w-7 h-7 text-primary/60" />
            </div>
            <p className="text-sm text-base-content/45">Hit shuffle to discover something unexpected</p>
          </div>
        )}
        {!randomLoading && randomBooks.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 stagger-children">
            {randomBooks.map(book => (
              <BookCard key={book.id} book={book}
                isWishlisted={wishlistIds.includes(book.id)} isRead={readIds.includes(book.id)}
                onToggleWishlist={onToggleWishlist} onToggleRead={onToggleRead} onOpenDetails={openDetails}
              />
            ))}
          </div>
        )}
      </section>

      <FeaturesSection />

      <footer className="mt-12 pb-8 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Divider */}
          <div className="flex items-center gap-4 mb-7">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-base-content/15 to-transparent" />
            <BookOpenIcon className="w-4 h-4 text-base-content/20" />
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-base-content/15 to-transparent" />
          </div>

          {/* Branding */}
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-sm font-semibold text-base-content/70 tracking-wide">Crafted by</span>
              <a
                href="https://theextremecoders.com"
                target="_blank"
                rel="noreferrer"
                className="group relative inline-flex items-center gap-1.5 font-serif text-sm font-bold tracking-tight transition-all duration-200"
                style={{ color: '#C26B38' }}
              >
                <span
                  className="relative"
                  style={{
                    background: 'linear-gradient(90deg,#C26B38,#E8A84C,#C26B38)',
                    backgroundSize: '200% auto',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    animation: 'gradient-x 3s linear infinite',
                  }}
                >
                  theextremecoders.com
                </span>
                <svg className="w-3 h-3 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" style={{color:'#C26B38', fill:'none', stroke:'currentColor', strokeWidth:2}} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" /></svg>
              </a>
            </div>
            <p className="text-[11px] text-base-content/30 leading-relaxed">
              Made with ❤ for book lovers · Your library stays in your browser
            </p>
          </div>
        </div>
      </footer>
    </main>
  )
}
