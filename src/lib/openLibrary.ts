import type { Book } from '../types'

// Enhanced in-memory + localStorage cache with in-flight dedupe for OpenLibrary helpers
const _cache = new Map<string, any>()
const _pending = new Map<string, Promise<any>>()
const cacheKey = (ns: string, k: string) => `${ns}::${k}`
const STORAGE_PREFIX = 'booklyst_cache_'

// Load from localStorage with expiration check
function loadFromStorage<T>(key: string): T | null {
  try {
    const item = localStorage.getItem(STORAGE_PREFIX + key)
    if (!item) return null
    const parsed = JSON.parse(item)
    if (parsed.expires && Date.now() > parsed.expires) {
      localStorage.removeItem(STORAGE_PREFIX + key)
      return null
    }
    return parsed.data as T
  } catch {
    return null
  }
}

// Save to localStorage with expiration
function saveToStorage(key: string, data: any, ttlMs: number): void {
  try {
    const item = {
      data,
      expires: Date.now() + ttlMs
    }
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(item))
  } catch {
    // Ignore localStorage errors (quota exceeded, etc.)
  }
}

async function withCache<T>(ns: string, key: string, fn: () => Promise<T>, ttlMs?: number): Promise<T> {
  const k = cacheKey(ns, key)
  
  // Check in-memory cache first
  if (_cache.has(k)) return _cache.get(k) as T
  
  // Check localStorage cache
  const stored = loadFromStorage<T>(k)
  if (stored !== null) {
    _cache.set(k, stored)
    return stored
  }
  
  // Check if already fetching
  if (_pending.has(k)) return _pending.get(k) as Promise<T>
  
  // Fetch and cache
  const p = fn()
  _pending.set(k, p as Promise<any>)
  try {
    const res = await p
    _cache.set(k, res)
    
    // Save to localStorage with TTL (default 1 hour if not specified)
    const cacheTtl = ttlMs ?? 1000 * 60 * 60
    saveToStorage(k, res, cacheTtl)
    
    // Clear from memory after TTL
    if (typeof ttlMs === 'number') {
      setTimeout(() => _cache.delete(k), ttlMs)
    }
    return res
  } finally {
    _pending.delete(k)
  }
}

export async function searchBooks(query: string, limit = 24, page = 1): Promise<Book[]> {
  if (!query) return []
  const key = `${query}::${limit}::${page}`
  return withCache('search', key, async () => {
    const q = encodeURIComponent(query)
    const pageParam = page && page > 1 ? `&page=${page}` : ''
    const res = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=${limit}${pageParam}`)
    if (!res.ok) throw new Error('OpenLibrary search failed')
    const json = await res.json()
    const docs = json.docs ?? []
    return docs.map((doc: any) => {
      const coverId = doc.cover_i ?? doc.cover_id
      const id = doc.key ?? doc.cover_edition_key ?? doc.isbn?.[0] ?? `${doc.title}_${doc.first_publish_year ?? ''}`
      return {
        id,
        title: doc.title,
        authors: doc.author_name ?? [],
        coverId,
        coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
        year: doc.first_publish_year
      } as Book
    })
  }, 1000 * 60 * 30) // cache search for 30 minutes
}



// Fetch detailed data for a single book/work. Supports work or edition keys (e.g. "/works/OL...W" or "/books/OL...M")
export async function getBookDetails(id: string): Promise<any> {
  if (!id) throw new Error('missing id')
  return withCache('details', id, async () => {
    // If id looks like a work/edition path (starts with /), use it directly
    if (id.startsWith('/')) {
      const res = await fetch(`https://openlibrary.org${id}.json`)
      if (!res.ok) throw new Error('Failed to fetch book details')
      return res.json()
    }

    // If id contains '/works/' or '/books/' just fetch that path
    if (id.includes('/works/') || id.includes('/books/')) {
      const path = id.startsWith('http') ? id : `https://openlibrary.org${id}`
      const res = await fetch(path + '.json')
      if (!res.ok) throw new Error('Failed to fetch book details')
      return res.json()
    }

    // If id looks like an ISBN, try the Books API first
    if (/^\d{9,}$/.test(id) || /^97[89]\d{10}$/.test(id) || /^\d{10,13}$/.test(id)) {
      // try the Books API
      const bib = `ISBN:${encodeURIComponent(id)}`
      const res = await fetch(`https://openlibrary.org/api/books?bibkeys=${bib}&format=json&jscmd=data`)
      if (res.ok) {
        const data = await res.json()
        const key = Object.keys(data)[0]
        return data[key]
      }
    }

    // Fallback: search by id string and use first doc's key
    const q = encodeURIComponent(id)
    const s = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=1`)
    if (!s.ok) throw new Error('Failed to search for book details')
    const sj = await s.json()
    const doc = (sj.docs && sj.docs[0]) || null
    if (!doc) throw new Error('No details found')
    const key = doc.key
    const r = await fetch(`https://openlibrary.org${key}.json`)
    if (!r.ok) throw new Error('Failed to fetch book details')
    return r.json()
  }, 1000 * 60 * 60 * 24) // cache details for 24 hours
}

// Fetch similar books using subjects from a work's details. We try up to the first
// three subjects and aggregate unique search results until `limit` is reached.
export async function getSimilarBooks(subjects: string[] | undefined, excludeKey?: string, limit = 8): Promise<Book[]> {
  if (!subjects || !subjects.length) return []
  const subjKey = (Array.isArray(subjects) ? subjects.slice(0, 5) : subjects).join('|')
  const key = `${subjKey}::${excludeKey ?? ''}::${limit}`
  return withCache('similar', key, async () => {
    const seen = new Set<string>()
    const out: Book[] = []
    const candidates = subjects.slice(0, 3)

    for (const subj of candidates) {
      if (out.length >= limit) break
      const q = encodeURIComponent(subj)
      const res = await fetch(`https://openlibrary.org/search.json?subject=${q}&limit=${limit}`)
      if (!res.ok) continue
      const json = await res.json()
      const docs = json.docs ?? []
      for (const doc of docs) {
        if (out.length >= limit) break
        const coverId = doc.cover_i ?? doc.cover_id
        const id = doc.key ?? doc.cover_edition_key ?? doc.isbn?.[0] ?? `${doc.title}_${doc.first_publish_year ?? ''}`
        if (excludeKey && (doc.key === excludeKey || id === excludeKey)) continue
        if (seen.has(id)) continue
        seen.add(id)
        out.push({
          id,
          title: doc.title,
          authors: doc.author_name ?? [],
          coverId,
          coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
          year: doc.first_publish_year
        } as Book)
      }
    }

    return out.slice(0, limit)
  }, 1000 * 60 * 60) // cache similar books for 1 hour
}

// Fetch trending books — OpenLibrary exposes daily/weekly/monthly trending lists. We try multiple response shapes
export async function getTrending(period: 'daily' | 'weekly' | 'monthly' = 'daily', limit = 12): Promise<Book[]> {
  const p = period || 'daily'
  const key = `${p}::${limit}`
  return withCache('trending', key, async () => {
    const url = `https://openlibrary.org/trending/${p}.json`
    const res = await fetch(url)
    if (!res.ok) throw new Error('OpenLibrary trending failed')
    const json = await res.json()
    const rawList: any[] = json.works ?? json.entries ?? json.books ?? (Array.isArray(json) ? json : json.items ?? [])
    if (!Array.isArray(rawList)) return []
    const mapped = rawList.slice(0, limit).map((doc: any) => {
      const source = doc.work ?? doc.book ?? doc
      const title = source.title || doc.title || doc.name || ''
      const authors = source.authors
        ? (Array.isArray(source.authors) ? source.authors.map((a: any) => a.name || a.author?.name).filter(Boolean) : [])
        : (source.author_name ?? doc.author_name ?? [])
      const coverId = source.covers?.[0] ?? source.cover_id ?? source.cover_i ?? doc.cover_i ?? doc.cover_id
      const id = source.key ?? doc.key ?? doc.cover_edition_key ?? (doc.edition_key && doc.edition_key[0]) ?? `${title}_${source.first_publish_year ?? ''}`
      return {
        id,
        title,
        authors,
        coverId,
        coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
        year: source.first_publish_year ?? source.first_publish_date ?? doc.first_publish_year
      } as Book
    })
    return mapped
  }, 1000 * 60 * 15) // cache trending for 15 minutes
}

// Fetch books by a specific author
export async function getBooksByAuthor(author: string, limit = 24, page = 1): Promise<Book[]> {
  if (!author) return []
  const key = `${author}::${limit}::${page}`
  return withCache('author', key, async () => {
    const q = encodeURIComponent(author)
    const pageParam = page && page > 1 ? `&page=${page}` : ''
    const res = await fetch(`https://openlibrary.org/search.json?author=${q}&limit=${limit}${pageParam}`)
    if (!res.ok) throw new Error('OpenLibrary author search failed')
    const json = await res.json()
    const docs = json.docs ?? []
    return docs.map((doc: any) => {
      const coverId = doc.cover_i ?? doc.cover_id
      const id = doc.key ?? doc.cover_edition_key ?? doc.isbn?.[0] ?? `${doc.title}_${doc.first_publish_year ?? ''}`
      return {
        id,
        title: doc.title,
        authors: doc.author_name ?? [],
        coverId,
        coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
        year: doc.first_publish_year
      } as Book
    })
  }, 1000 * 60 * 30) // cache author searches for 30 minutes
}
