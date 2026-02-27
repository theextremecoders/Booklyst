import React from 'react'
import Header from './components/Header'
import Home from './pages/Home'
import Library from './pages/Library'
import BookPage from './pages/Book'
import { useLocalStorage } from './hooks/useLocalStorage'

type Page = 'home' | 'library' | 'book'

export default function App() {
  // helpers: format path for book URLs and parse bookId from path
  const formatBookPath = (id?: string | null) => {
    if (!id) return '/'
    if (id.startsWith('/')) {
      // preserve OpenLibrary path segments (e.g. /works/OL...)
      const seg = id.slice(1).split('/').map(s => encodeURIComponent(s)).join('/')
      return `/book/${seg}`
    }
    return `/book/${encodeURIComponent(id)}`
  }

  const parseBookIdFromPath = (path: string) => {
    const rem = path.replace(/^\/book\/?/, '')
    if (!rem) return null
    const decoded = decodeURIComponent(rem)
    // if the path contains a segment (e.g. works/OL...), restore leading '/'
    return decoded.includes('/') ? '/' + decoded : decoded
  }

  const [page, setPage] = React.useState<Page>(() => {
    const p = window?.location?.pathname || '/'
    if (p.startsWith('/book/')) return 'book'
    return p === '/library' ? 'library' : 'home'
  })

  const [bookId, setBookId] = React.useState<string | null>(() => {
    const p = window?.location?.pathname || ''
    return p.startsWith('/book/') ? parseBookIdFromPath(p) : null
  })

  const [wishlist, setWishlist] = useLocalStorage<string[]>('booklyst:wishlist', [])
  const [readList, setReadList] = useLocalStorage<string[]>('booklyst:read', [])
  const [libraryInitialTab, setLibraryInitialTab] = React.useState<'wishlist' | 'read'>('wishlist')

  const toggleWishlist = (id: string) => setWishlist(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [id, ...prev]))
  const toggleRead = (id: string) => setReadList(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [id, ...prev]))
  const clearWishlist = () => setWishlist([])
  const clearRead = () => setReadList([])

  // navigate helper that syncs URL and state
  const navigate = (p: Page, replace = false, id?: string | null) => {
    setPage(p)
    // always scroll to top when changing pages
    try { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) } catch (_) { window.scrollTo(0, 0) }
    try {
      if (p === 'book') {
        const path = formatBookPath(id)
        setBookId(id ?? null)
        if (replace) window.history.replaceState({ page: p, id }, '', path)
        else window.history.pushState({ page: p, id }, '', path)
        return
      }

      setBookId(null)
      const path = p === 'library' ? '/library' : '/'
      if (replace) window.history.replaceState({ page: p }, '', path)
      else window.history.pushState({ page: p }, '', path)
    } catch (e) {
      // ignore
    }
  }

  // initialize history state / respond to browser navigation
  React.useEffect(() => {
    const path = window.location.pathname
    const initial = path.startsWith('/book/') ? 'book' : (path === '/library' ? 'library' : 'home')
    const initialId = path.startsWith('/book/') ? parseBookIdFromPath(path) : null
    window.history.replaceState({ page: initial, id: initialId }, '', window.location.pathname)

    const onPop = (e: PopStateEvent) => {
      const state = (e.state || {}) as any
      const p = state?.page ?? (window.location.pathname.startsWith('/book/') ? 'book' : (window.location.pathname === '/library' ? 'library' : 'home'))
      setPage(p as Page)
      setBookId(state?.id ?? (window.location.pathname.startsWith('/book/') ? parseBookIdFromPath(window.location.pathname) : null))
      try { window.scrollTo(0, 0) } catch (_) { /* ignore */ }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // respond to lightweight cross-component navigation events (used by Library empty CTA)
  React.useEffect(() => {
    function onNav(e: any) {
      const p = e?.detail
      if (p === 'home' || p === 'library') navigate(p)
      if (p && typeof p === 'object' && p.page === 'book') navigate('book', false, p.id)
    }
    window.addEventListener('booklyst:navigate', onNav as EventListener)
    return () => window.removeEventListener('booklyst:navigate', onNav as EventListener)
  }, [])

  return (
    <div className="min-h-screen bg-base-200 text-base-content overflow-x-hidden">
      <Header
        wishlistCount={wishlist.length}
        readCount={readList.length}
        currentPage={page}
        onNavigate={(p) => navigate(p as Page)}
        onNavigateLibrary={(tab) => setLibraryInitialTab(tab)}
      />

      {page === 'home' ? (
        <Home
          wishlistIds={wishlist}
          readIds={readList}
          onToggleWishlist={toggleWishlist}
          onToggleRead={toggleRead}
          onOpenBook={(id: string) => navigate('book', false, id)}
        />
      ) : page === 'library' ? (
        <Library
          wishlistIds={wishlist}
          readIds={readList}
          onToggleWishlist={toggleWishlist}
          onToggleRead={toggleRead}
          onClearWishlist={clearWishlist}
          onClearRead={clearRead}
          onOpenBook={(id: string) => navigate('book', false, id)}
          initialTab={libraryInitialTab}
        />
      ) : (
        <BookPage
          bookId={bookId}
          wishlistIds={wishlist}
          readIds={readList}
          onToggleWishlist={toggleWishlist}
          onToggleRead={toggleRead}
          onBack={() => navigate('home')}
          onOpenBook={(id: string) => navigate('book', false, id)}
        />
      )}
    </div>
  )
}
