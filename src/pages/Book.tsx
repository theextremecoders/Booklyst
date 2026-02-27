import React, { useEffect, useRef, useState } from 'react'
import {
  ChevronLeftIcon,
  HeartIcon as HeartOutline,
  BookOpenIcon,
  TagIcon,
  BuildingStorefrontIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid, CheckCircleIcon, StarIcon } from '@heroicons/react/24/solid'
import { getBookDetails, getSimilarBooks } from '../lib/openLibrary'
import type { Book } from '../types'
import BookCard from '../components/BookCard'
import LoadingSpinner from '../components/LoadingSpinner'
import confetti from 'canvas-confetti'

const authorNameCache = new Map<string, string | null>()

type Props = {
  bookId: string | null
  wishlistIds: string[]
  readIds: string[]
  onToggleWishlist: (id: string) => void
  onToggleRead: (id: string) => void
  onBack?: () => void
  onOpenBook?: (id: string) => void
}

function fireConfetti(el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  confetti({
    particleCount: 45, spread: 60,
    origin: { x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight },
    colors: ['#C26B38','#E8A84C','#D4936A','#F5D5A5','#fff'],
    scalar: 0.9, ticks: 100, gravity: 1.1,
  })
}

export default function BookPage({ bookId, wishlistIds, readIds, onToggleWishlist, onToggleRead, onBack, onOpenBook }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [details, setDetails] = useState<any>(null)

  const [similarBooks, setSimilarBooks] = useState<Book[]>([])
  const [similarLoading, setSimilarLoading] = useState(false)
  const [similarError, setSimilarError] = useState<string | null>(null)
  const [similarFetched, setSimilarFetched] = useState(false)

  const wishlistBtnRef = useRef<HTMLButtonElement>(null)

  // ── Load book details ────────────────────────────────────────────
  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true); setError(null); setDetails(null)
      try {
        if (!bookId) throw new Error('No book id')
        const d = await getBookDetails(bookId)
        if (!mounted) return
        setDetails(d)
      } catch (e: any) {
        if (!mounted) return
        setError(e.message ?? 'Failed to load book')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [bookId])

  // ── Load similar books ───────────────────────────────────────────
  const loadSimilar = React.useCallback(async (opts?: { force?: boolean }) => {
    if (!details) return
    if (similarFetched && !opts?.force) return
    setSimilarFetched(false); setSimilarLoading(true); setSimilarError(null); setSimilarBooks([])
    try {
      const subjects = Array.isArray(details?.subjects) ? details.subjects
        : (details?.subject_places ?? details?.subject_people ?? details?.subject_times ?? [])
      setSimilarBooks(await getSimilarBooks(subjects, details?.key ?? bookId, 8))
    } catch (e: any) { setSimilarError(e.message ?? 'Failed') }
    finally { setSimilarLoading(false); setSimilarFetched(true) }
  }, [details, bookId, similarFetched])

  useEffect(() => {
    let mounted = true
    if (!details) return
    loadSimilar()
    return () => { mounted = false }
  }, [details, loadSimilar])

  // ── Derived fields ───────────────────────────────────────────────
  const coverUrl = details?.covers?.length ? `https://covers.openlibrary.org/b/id/${details.covers[0]}-L.jpg` : undefined
  const title = details?.title ?? 'Unknown'

  const authors: string[] | undefined = (() => {
    if (details?.authors && Array.isArray(details.authors) && details.authors.length) {
      const mapped = details.authors.map((a: any) => {
        if (!a) return null
        if (typeof a === 'string') return a
        if (a.name) return a.name
        if (a.author?.name) return a.author.name
        if (a.author?.key) return a.author.key
        if (a.key) return a.key
        return null
      }).filter(Boolean)
      if (mapped.length) return mapped as string[]
    }
    if (details?.by_statement) {
      const cleaned = String(details.by_statement).replace(/^\s*by\s+/i, '').trim()
      if (cleaned) return [cleaned]
    }
    if (Array.isArray(details?.author_name) && details.author_name.length) return details.author_name
    return undefined
  })()

  const [resolvedAuthors, setResolvedAuthors] = useState<string[] | undefined>()
  const [authorResolving, setAuthorResolving] = useState(false)

  useEffect(() => {
    let mounted = true
    async function resolve() {
      if (!details) return setResolvedAuthors(undefined)
      const readable = (authors || []).filter(a => a && !String(a).startsWith('/'))
      if (readable.length > 0) { setResolvedAuthors(undefined); return }
      const keys = (authors || []).map(a => String(a)).filter(Boolean)
      if (!keys.length) { setResolvedAuthors(undefined); return }
      setAuthorResolving(true)
      try {
        const fetched = await Promise.all(keys.map(async k => {
          const norm = k.startsWith('/authors/') ? k : (k.startsWith('authors/') ? `/${k}` : k)
          if (authorNameCache.has(norm)) return authorNameCache.get(norm) || null
          try {
            const path = norm.startsWith('/') ? `https://openlibrary.org${norm}.json` : `https://openlibrary.org/authors/${encodeURIComponent(norm)}.json`
            const res = await fetch(path)
            if (!res.ok) return null
            const j = await res.json()
            const name = j.name || j.personal_name || null
            authorNameCache.set(norm, name); return name
          } catch { authorNameCache.set(norm, null); return null }
        }))
        const names = fetched.filter(Boolean) as string[]
        if (!mounted) return
        if (names.length) setResolvedAuthors(names)
        else setResolvedAuthors(undefined)
      } finally { if (mounted) setAuthorResolving(false) }
    }
    resolve()
    return () => { mounted = false }
  }, [details])

  const displayAuthors = resolvedAuthors && resolvedAuthors.length
    ? resolvedAuthors.join(', ')
    : ((authors || []).filter(a => typeof a === 'string' && !String(a).startsWith('/')) || []).join(', ') || 'Unknown author'

  const description = details?.description
    ? (typeof details.description === 'string' ? details.description : details.description.value)
    : details?.excerpts?.[0]?.text

  const publishedLabel = details?.publish_date ?? details?.first_publish_date
    ?? (details?.created?.value ? String(new Date(details.created.value).getFullYear()) : undefined)

  const identifiers = details?.identifiers ?? { isbn_10: details?.isbn_10, isbn_13: details?.isbn_13 }
  const subjects = Array.isArray(details?.subjects) ? details.subjects
    : (details?.subject_places ?? details?.subject_people ?? details?.subject_times ?? null)

  const isbn = identifiers?.isbn_13?.[0] ?? identifiers?.isbn_10?.[0]
  const buyQuery = isbn ? isbn : `${title}${displayAuthors ? ` ${displayAuthors}` : ''}`
  const stores = [
    { label: 'Amazon', href: isbn ? `https://www.amazon.com/dp/${isbn}` : `https://www.amazon.com/s?k=${encodeURIComponent(buyQuery)}` },
    { label: 'Bookshop.org', href: `https://bookshop.org/search?q=${encodeURIComponent(buyQuery)}` },
    { label: 'Barnes & Noble', href: `https://www.barnesandnoble.com/s/${encodeURIComponent(buyQuery)}` },
    { label: 'Google Books', href: `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(buyQuery)}` },
    { label: 'Find copies', href: isbn ? `https://www.bookfinder.com/search/?isbn=${isbn}&st=sh&ac=qr` : `https://www.bookfinder.com/search/?keywords=${encodeURIComponent(buyQuery)}&st=sh&ac=qr` },
  ]

  const handleOpenSimilar = (id: string) => {
    if (!id) return
    if (onOpenBook) { onOpenBook(id); return }
    try {
      const path = id.startsWith('/') ? `/book/${id.slice(1).split('/').map(encodeURIComponent).join('/')}` : `/book/${encodeURIComponent(id)}`
      window.history.pushState({ page: 'book', id }, '', path)
      window.dispatchEvent(new PopStateEvent('popstate', { state: { page: 'book', id } }))
    } catch {}
  }

  const isWishlisted = wishlistIds.includes(bookId || '')
  const isRead = readIds.includes(bookId || '')

  const handleWishlistToggle = () => {
    if (!bookId) return
    const wasWishlisted = isWishlisted
    onToggleWishlist(bookId)
    if (!wasWishlisted && wishlistBtnRef.current) fireConfetti(wishlistBtnRef.current)
  }

  return (
    <main className="page-enter">
      {/* ── Immersive hero with blurred cover background ─────────── */}
      <div className="relative overflow-hidden min-h-[20rem]">
        {/* Blurred bg cover */}
        {coverUrl && !loading && (
          <div className="absolute inset-0 z-0">
            <img src={coverUrl} alt="" className="w-full h-full object-cover" style={{ filter: 'blur(60px) saturate(1.3) brightness(0.35)', transform: 'scale(1.15)' }} aria-hidden />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/20 to-base-100" />
          </div>
        )}
        {!coverUrl && !loading && (
          <div className="absolute inset-0 z-0"
            style={{ background: 'linear-gradient(135deg, rgba(194,107,56,0.25), rgba(232,168,76,0.12), transparent)' }} />
        )}

        {/* Nav bar inside hero */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 pt-5 flex items-center gap-3">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-sm font-medium hover:bg-white/20 transition-all"
            onClick={() => onBack ? onBack() : window.history.back()}
            aria-label="Back"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            Back
          </button>
        </div>

        {/* Hero content */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 pb-10 pt-6 flex flex-col sm:flex-row gap-7 items-start sm:items-end">
          {/* Cover */}
          <div className="flex-shrink-0">
            {loading ? (
              <div className="skeleton w-36 h-52 rounded-2xl shadow-2xl" />
            ) : coverUrl ? (
              <img
                src={coverUrl} alt={title}
                className="w-36 sm:w-44 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] ring-1 ring-white/10 animate-scale-in"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div className="w-36 sm:w-44 h-52 rounded-2xl flex items-center justify-center shadow-xl"
                style={{ background: 'linear-gradient(135deg, #C26B38, #E8A84C)' }}>
                <BookOpenIcon className="w-12 h-12 text-white/60" />
              </div>
            )}
          </div>

          {/* Title + meta + CTA */}
          <div className={`flex-1 min-w-0 ${coverUrl || !loading ? 'text-white' : ''}`}>
            {loading ? (
              <div className="space-y-3">
                <div className="skeleton h-9 w-3/4 rounded-xl" />
                <div className="skeleton h-4 w-1/2 rounded" />
              </div>
            ) : (
              <>
                <h1 className="font-serif text-2xl sm:text-4xl font-black leading-tight mb-2 drop-shadow-md">{title}</h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm mb-4 opacity-90">
                  {authorResolving ? (
                    <div className="skeleton h-4 w-32 rounded" />
                  ) : (
                    <span className="font-medium">{displayAuthors}</span>
                  )}
                  {publishedLabel && (
                    <span className="opacity-75 text-xs">Published {publishedLabel}</span>
                  )}
                  {details?.number_of_pages && (
                    <span className="opacity-75 text-xs">{details.number_of_pages} pages</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 mt-1">
                  <button
                    ref={wishlistBtnRef}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 border
                      ${isWishlisted
                        ? 'bg-white/20 backdrop-blur-md border-white/30 text-white'
                        : 'bg-white/10 backdrop-blur-md border-white/20 text-white/90 hover:bg-white/20'
                      }`}
                    onClick={handleWishlistToggle}
                    aria-pressed={isWishlisted}
                  >
                    {isWishlisted ? <HeartSolid className="w-4 h-4 text-red-400" /> : <HeartOutline className="w-4 h-4" />}
                    {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
                  </button>

                  <button
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 border
                      ${isRead
                        ? 'bg-success/30 backdrop-blur-md border-success/40 text-white'
                        : 'bg-white/10 backdrop-blur-md border-white/20 text-white/90 hover:bg-white/20'
                      }`}
                    onClick={() => bookId && onToggleRead(bookId)}
                    aria-pressed={isRead}
                  >
                    <CheckCircleIcon className={`w-4 h-4 ${isRead ? 'text-green-300' : ''}`} />
                    {isRead ? 'Read ✓' : 'Mark as Read'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: description + subjects */}
          <div className="lg:col-span-3 space-y-6">

            {/* Description */}
            {(loading || description) && (
              <div className="glass-card p-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <DocumentTextIcon className="w-5 h-5 text-primary" />
                  <h2 className="font-serif text-lg font-bold">About this book</h2>
                </div>
                {loading
                  ? <div className="space-y-2.5"><div className="skeleton h-4 rounded" /><div className="skeleton h-4 w-5/6 rounded" /><div className="skeleton h-4 w-4/6 rounded" /></div>
                  : <p className="text-sm text-base-content/75 leading-relaxed whitespace-pre-line">{description}</p>
                }
              </div>
            )}

            {/* Subjects / Tags */}
            {!loading && subjects && subjects.length > 0 && (
              <div className="glass-card p-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <TagIcon className="w-5 h-5 text-primary" />
                  <h2 className="font-serif text-lg font-bold">Subjects & Tags</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {subjects.slice(0, 24).map((s: string, i: number) => (
                    <span key={i} className="px-2.5 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Similar books */}
            {(similarLoading || similarBooks.length > 0 || similarError) && (
              <div className="-mx-4 sm:mx-0 sm:glass-card sm:rounded-2xl sm:p-6">
                {/* Header — padded on mobile */}
                <div className="px-4 sm:px-0 flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <StarIcon className="w-5 h-5 text-primary" />
                    <h2 className="font-serif text-lg font-bold">You might also like</h2>
                  </div>
                  {similarLoading && <LoadingSpinner size={16} />}
                </div>

                {similarError && !similarLoading && (
                  <div className="px-4 sm:px-0 flex items-center gap-3">
                    <span className="text-sm text-error">{similarError}</span>
                    <button className="text-xs px-3 py-1.5 rounded-lg bg-base-200 hover:bg-base-300 transition-colors"
                      onClick={() => loadSimilar({ force: true })}>
                      Retry
                    </button>
                  </div>
                )}

                {!similarLoading && similarFetched && !similarError && similarBooks.length === 0 && (
                  <p className="px-4 sm:px-0 text-xs text-base-content/50">No similar books found.</p>
                )}

                {similarBooks.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 px-2 sm:px-0">
                    {similarBooks.map(b => (
                      <BookCard key={b.id} book={b}
                        isWishlisted={wishlistIds.includes(b.id)}
                        isRead={readIds.includes(b.id)}
                        onToggleWishlist={onToggleWishlist}
                        onToggleRead={onToggleRead}
                        onOpenDetails={handleOpenSimilar}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: metadata + buy links */}
          <div className="lg:col-span-2 space-y-6">

            {/* Book metadata */}
            {!loading && details && (
              <div className="glass-card p-5 space-y-4">
                <h2 className="font-serif text-base font-bold">Book Details</h2>

                {[
                  { label: 'Publisher', value: Array.isArray(details?.publishers) ? details.publishers.join(', ') : details?.publisher },
                  { label: 'Published', value: publishedLabel },
                  { label: 'Pages', value: details?.number_of_pages && `${details.number_of_pages} pages` },
                  { label: 'Language', value: details?.languages?.map((l: any) => l.key?.replace('/languages/','') || l).join(', ') },
                  { label: 'ISBN-13', value: identifiers?.isbn_13?.[0] },
                  { label: 'ISBN-10', value: identifiers?.isbn_10?.[0] },
                ].filter(({ value }) => value).map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-start gap-2 text-sm">
                    <span className="text-base-content/50 flex-shrink-0">{label}</span>
                    <span className="font-medium text-right text-xs leading-relaxed max-w-[60%]">{String(value)}</span>
                  </div>
                ))}
              </div>
            )}
            {loading && <div className="glass-card p-5"><div className="skeleton h-32 rounded" /></div>}

            {/* Where to buy */}
            {!loading && details && (
              <div className="glass-card p-5">
                <div className="flex items-center gap-2.5 mb-4">
                  <BuildingStorefrontIcon className="w-5 h-5 text-primary" />
                  <h2 className="font-serif text-base font-bold">Where to Buy</h2>
                </div>
                <div className="flex flex-col gap-1.5">
                  {stores.map(({ label, href }) => (
                    <a key={label} href={href} target="_blank" rel="noreferrer"
                      className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-base-200/60 hover:bg-base-200 border border-base-content/8 transition-all text-sm font-medium hover:text-primary group">
                      <span>{label}</span>
                      <ChevronLeftIcon className="w-3.5 h-3.5 rotate-180 opacity-40 group-hover:opacity-80 group-hover:translate-x-0.5 transition-all" />
                    </a>
                  ))}
                </div>
                <p className="text-[10px] text-base-content/35 mt-3 leading-relaxed">
                  Prices & availability vary by retailer. Links use ISBN when available.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
