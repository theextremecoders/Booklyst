import React, { useEffect, useMemo, useState } from 'react'
import type { Book } from '../types'
import { getBookDetails, searchBooks } from '../lib/openLibrary'
import BookCard from '../components/BookCard'
import SearchBar from '../components/SearchBar'
import LoadingSpinner from '../components/LoadingSpinner'
import {
  ChevronDownIcon, TrashIcon, Bars3Icon,
  HeartIcon, BookOpenIcon, FunnelIcon, ArrowRightIcon, ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid, CheckCircleIcon } from '@heroicons/react/24/solid'

type Props = {
  wishlistIds: string[]
  readIds: string[]
  onToggleWishlist: (id: string) => void
  onToggleRead: (id: string) => void
  onClearWishlist?: () => void
  onClearRead?: () => void
  onOpenBook?: (id: string) => void
  initialTab?: 'wishlist' | 'read'
}

function mapDetailsToBook(id: string, d: any): Book {
  const coverId = d?.covers?.[0] ?? d?.cover_id ?? d?.cover_i
  return {
    id,
    title: d?.title ?? d?.name ?? id,
    authors: (Array.isArray(d?.authors)
      ? d.authors.map((a: any) => a.name || a.author?.name).filter(Boolean)
      : d?.by_statement ? [d.by_statement] : []) as string[],
    coverId,
    coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
    year: d?.first_publish_date
      ? Number(String(d.first_publish_date).slice(0, 4))
      : d?.created?.value ? new Date(d.created.value).getFullYear() : undefined,
  }
}

export default function Library({
  wishlistIds, readIds, onToggleWishlist, onToggleRead,
  onClearWishlist, onClearRead, onOpenBook, initialTab,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [wishlistBooks, setWishlistBooks] = useState<Book[]>([])
  const [readBooks, setReadBooks] = useState<Book[]>([])

  const [tab, setTab] = useState<'wishlist' | 'read'>(initialTab ?? 'wishlist')
  useEffect(() => { if (initialTab) setTab(initialTab) }, [initialTab])

  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'recent' | 'title_asc' | 'title_desc' | 'author_asc'>('recent')
  const [manageMode, setManageMode] = useState(false)
  const [selected, setSelected] = useState<{ wishlist: Record<string,boolean>; read: Record<string,boolean> }>({ wishlist: {}, read: {} })
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[]>([])

  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true); setError(null)
      try {
        const uniqueIds = Array.from(new Set([...wishlistIds, ...readIds]))
        const CONCURRENCY = 6
        const results: (Book | null)[] = []
        for (let i = 0; i < uniqueIds.length; i += CONCURRENCY) {
          const chunk = uniqueIds.slice(i, i + CONCURRENCY)
          const chunkRes = await Promise.all(chunk.map(async id => {
            try { return mapDetailsToBook(id, await getBookDetails(id)) }
            catch { return null }
          }))
          results.push(...chunkRes)
        }
        if (!mounted) return
        const valid = results.filter((r): r is Book => Boolean(r))

        // Enrich missing authors
        const needsLookup = valid.filter(b => !b.authors || b.authors.length === 0)
        if (needsLookup.length > 0) {
          await Promise.all(needsLookup.map(async b => {
            try {
              const found = await searchBooks(b.title || b.id, 1)
              if (found?.[0]?.authors?.length) b.authors = found[0].authors
            } catch {}
          }))
        }

        const map = new Map(valid.map(b => [b.id, b]))
        setWishlistBooks(wishlistIds.map(id => map.get(id)).filter(Boolean) as Book[])
        setReadBooks(readIds.map(id => map.get(id)).filter(Boolean) as Book[])
      } catch (e: any) {
        if (!mounted) return
        setError(e.message ?? 'Failed to load')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [wishlistIds, readIds])

  const items = tab === 'wishlist' ? wishlistBooks : readBooks

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let out = items.filter(b => {
      if (!q) return true
      return `${b.title} ${b.authors?.join(' ')}`.toLowerCase().includes(q)
    })
    if (sortBy === 'recent')     out = [...out].sort((a, b) => (b.year || 0) - (a.year || 0))
    if (sortBy === 'title_asc')  out = [...out].sort((a, b) => a.title.localeCompare(b.title))
    if (sortBy === 'title_desc') out = [...out].sort((a, b) => b.title.localeCompare(a.title))
    if (sortBy === 'author_asc') out = [...out].sort((a, b) => (a.authors?.[0] || '').localeCompare(b.authors?.[0] || ''))
    return out
  }, [items, query, sortBy])

  const selectedCount = Object.values(selected[tab] || {}).filter(Boolean).length
  const allVisibleSelected = filtered.length > 0 && filtered.every(b => !!(selected[tab]?.[b.id]))

  const toggleSelect = (id: string, checked: boolean) =>
    setSelected(prev => ({ ...prev, [tab]: { ...prev[tab], [id]: checked } }))

  const clearSelection = () => setSelected(prev => ({ ...prev, [tab]: {} }))

  const toggleSelectAllVisible = () => {
    setSelected(prev => {
      const tabMap = { ...prev[tab] }
      if (allVisibleSelected) { filtered.forEach(b => { delete tabMap[b.id] }) }
      else { filtered.forEach(b => { tabMap[b.id] = true }) }
      return { ...prev, [tab]: tabMap }
    })
  }

  const removeSelected = () => {
    const ids = Object.entries(selected[tab] || {}).filter(([, v]) => v).map(([k]) => k)
    if (!ids.length) return
    setBulkDeleteIds(ids); setShowBulkConfirm(true)
  }

  const performBulkDelete = () => {
    bulkDeleteIds.forEach(id => {
      if (tab === 'wishlist') onToggleWishlist(id)
      else onToggleRead(id)
    })
    clearSelection(); setBulkDeleteIds([]); setShowBulkConfirm(false)
  }

  const moveToReadSelected = () => {
    const ids = Object.entries(selected[tab] || {}).filter(([, v]) => v).map(([k]) => k)
    ids.forEach(id => {
      if (!readIds.includes(id)) onToggleRead(id)
      if (wishlistIds.includes(id)) onToggleWishlist(id)
    })
    clearSelection()
  }

  const openDetails = (id: string) => {
    if (!id) return
    if (typeof onOpenBook === 'function') { onOpenBook(id); return }
    try {
      const path = id.startsWith('/')
        ? `/book/${id.slice(1).split('/').map(encodeURIComponent).join('/')}`
        : `/book/${encodeURIComponent(id)}`
      window.history.pushState({ page: 'book', id }, '', path)
      window.dispatchEvent(new PopStateEvent('popstate', { state: { page: 'book', id } }))
    } catch {}
  }

  const totalBooks = wishlistIds.length + readIds.length

  return (
    <main className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-10 page-enter">

      {/* ── Page header ─────────────────────────────────────── */}
      <div className="mb-8 flex flex-col md:flex-row md:items-start md:justify-between gap-5">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #C26B38, #E8A84C)' }}>
              <BookOpenIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold leading-tight">Your Library</h1>
              {loading
                ? <div className="skeleton h-3.5 w-40 rounded mt-1" />
                : <p className="text-xs text-base-content/50 mt-0.5">{totalBooks} saved {totalBooks === 1 ? 'book' : 'books'} across your lists</p>
              }
            </div>
            {loading && <LoadingSpinner />}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-56">
            <SearchBar value={query} onChange={setQuery} placeholder="Filter by title or author" compact />
          </div>

          {/* Sort dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm bg-base-200 hover:bg-base-300 border border-base-content/10 transition-all">
              <FunnelIcon className="w-3.5 h-3.5" />Sort
              <ChevronDownIcon className="w-3.5 h-3.5 opacity-60" />
            </button>
            <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-base-100 border border-base-content/10 shadow-xl z-10 overflow-hidden
              opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 origin-top-right scale-95 group-hover:scale-100">
              {[
                { value: 'recent',     label: 'Most recent' },
                { value: 'title_asc',  label: 'Title A–Z' },
                { value: 'title_desc', label: 'Title Z–A' },
                { value: 'author_asc', label: 'Author A–Z' },
              ].map(opt => (
                <button key={opt.value}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-base-200
                    ${sortBy === opt.value ? 'text-primary font-medium bg-primary/6' : 'text-base-content/75'}`}
                  onClick={() => setSortBy(opt.value as any)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Manage toggle */}
          <button
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm border transition-all
              ${manageMode
                ? 'bg-primary text-primary-content border-primary shadow-md'
                : 'bg-base-200 hover:bg-base-300 border-base-content/10'}`}
            onClick={() => { setManageMode(v => !v); if (manageMode) clearSelection() }}
          >
            <Bars3Icon className="w-3.5 h-3.5" />
            {manageMode ? 'Done' : 'Manage'}
          </button>
        </div>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 mb-6 bg-base-200/60 rounded-2xl p-1 w-fit">
        {([
          { key: 'wishlist', label: 'Wishlist', count: wishlistIds.length, Icon: HeartSolid, activeColor: 'text-primary' },
          { key: 'read',     label: 'Read',     count: readIds.length,     Icon: CheckCircleIcon, activeColor: 'text-success' },
        ] as const).map(({ key, label, count, Icon, activeColor }) => (
          <button key={key}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
              ${tab === key ? 'bg-base-100 shadow-sm text-base-content' : 'text-base-content/55 hover:text-base-content'}`}
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
          >
            <Icon className={`w-4 h-4 ${tab === key ? activeColor : ''}`} />
            {label}
            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-lg min-w-[1.5rem] text-center
              ${tab === key ? 'bg-primary/12 text-primary' : 'bg-base-content/10 text-base-content/50'}`}>
              {count}
            </span>
          </button>
        ))}

        {/* Bulk actions row */}
        {manageMode && (
          <div className="flex items-center gap-2 ml-2 pl-2 border-l border-base-content/10">
            <button className="px-2.5 py-1.5 text-xs rounded-lg bg-base-300 hover:bg-base-200 transition-colors disabled:opacity-40"
              onClick={toggleSelectAllVisible} disabled={filtered.length === 0}>
              {allVisibleSelected ? 'None' : 'All'}
            </button>
            {selectedCount > 0 && (
              <>
                <span className="text-xs text-base-content/50">{selectedCount} sel.</span>
                <button className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg bg-error/15 text-error hover:bg-error/25 transition-colors"
                  onClick={removeSelected}>
                  <TrashIcon className="w-3 h-3" />Remove
                </button>
                {tab === 'wishlist' && (
                  <button className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg bg-base-200 hover:bg-base-300 transition-colors"
                    onClick={moveToReadSelected}>
                    <ArrowRightOnRectangleIcon className="w-3 h-3" />Move to Read
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Content ──────────────────────────────────────────── */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden">
              <div className="skeleton h-56 w-full" style={{ animationDelay: `${i * 70}ms` }} />
              <div className="bg-base-100 p-3 space-y-2">
                <div className="skeleton h-3.5 w-3/4 rounded" />
                <div className="skeleton h-2.5 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-5 py-20 rounded-3xl border border-base-content/6 bg-base-200/20">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,rgba(194,107,56,.12),rgba(232,168,76,.07))' }}>
            {tab === 'wishlist'
              ? <HeartIcon className="w-7 h-7 text-primary/50" />
              : <BookOpenIcon className="w-7 h-7 text-primary/50" />
            }
          </div>
          <div className="text-center">
            <div className="font-serif text-xl font-bold mb-1">
              {query ? 'No matches found' : `Your ${tab === 'wishlist' ? 'wishlist' : 'read list'} is empty`}
            </div>
            <p className="text-sm text-base-content/50 max-w-xs">
              {query ? 'Try a different search term.' : `Books you ${tab === 'wishlist' ? 'save' : 'mark as read'} will appear here.`}
            </p>
          </div>
          {!query && (
            <button
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-content transition-all btn-glow"
              style={{ background: 'linear-gradient(135deg,#C26B38,#E8A84C)' }}
              onClick={() => window.dispatchEvent(new CustomEvent('booklyst:navigate', { detail: 'home' }))}
            >
              Discover books <ArrowRightIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 stagger-children">
          {filtered.map(book => (
            <BookCard
              key={book.id}
              book={book}
              isWishlisted={wishlistIds.includes(book.id)}
              isRead={readIds.includes(book.id)}
              onToggleWishlist={onToggleWishlist}
              onToggleRead={onToggleRead}
              onOpenDetails={openDetails}
              selectable={manageMode}
              selected={manageMode ? !!(selected[tab]?.[book.id]) : false}
              onSelect={manageMode ? toggleSelect : undefined}
              isLibraryView
              onDelete={id => {
                const label = tab === 'wishlist' ? 'wishlist' : 'read list'
                if (!confirm(`Remove from ${label}?`)) return
                if (tab === 'wishlist') onToggleWishlist(id)
                else onToggleRead(id)
                setSelected(s => { const n = { ...s, [tab]: { ...s[tab] } }; delete n[tab][id]; return n })
              }}
            />
          ))}
        </div>
      )}

      {/* Bulk confirm */}
      {showBulkConfirm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="glass-card w-full max-w-sm p-6 animate-scale-in">
            <h3 className="font-serif text-lg font-bold mb-1">Confirm removal</h3>
            <p className="text-sm text-base-content/60 mb-5">
              Remove {bulkDeleteIds.length} {bulkDeleteIds.length === 1 ? 'book' : 'books'} from your {tab}?
              This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button className="px-4 py-2 rounded-xl text-sm bg-base-200 hover:bg-base-300 transition-all"
                onClick={() => { setBulkDeleteIds([]); setShowBulkConfirm(false) }}>
                Cancel
              </button>
              <button className="px-4 py-2 rounded-xl text-sm font-semibold bg-error text-white hover:opacity-90 transition-all"
                onClick={performBulkDelete}>
                Remove {bulkDeleteIds.length}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error mt-6">{error}</div>
      )}
    </main>
  )
}
