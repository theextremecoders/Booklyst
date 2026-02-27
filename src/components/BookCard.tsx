import React, { useRef, useState } from 'react'
import type { Book } from '../types'
import { HeartIcon as HeartOutline, BookmarkIcon as BookmarkOutline, BookOpenIcon, TrashIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid, CheckCircleIcon } from '@heroicons/react/24/solid'
import confetti from 'canvas-confetti'

type Props = {
  book: Book
  isWishlisted: boolean
  isRead: boolean
  onToggleWishlist: (id: string) => void
  onToggleRead: (id: string) => void
  onOpenDetails?: (id: string) => void
  selectable?: boolean
  selected?: boolean
  onSelect?: (id: string, checked: boolean) => void
  isLibraryView?: boolean
  onDelete?: (id: string) => void
}

/** Fire a small confetti burst from a button element */
function fireConfetti(el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const x = (rect.left + rect.width / 2) / window.innerWidth
  const y = (rect.top + rect.height / 2) / window.innerHeight
  confetti({
    particleCount: 30,
    spread: 55,
    origin: { x, y },
    colors: ['#C26B38', '#E8A84C', '#D4936A', '#F5D5A5', '#fff'],
    scalar: 0.85,
    ticks: 90,
    gravity: 1.2,
  })
}

export default function BookCard({
  book, isWishlisted, isRead,
  onToggleWishlist, onToggleRead, onOpenDetails,
  selectable = false, selected = false, onSelect,
  isLibraryView = false, onDelete,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const wishlistBtnRef = useRef<HTMLButtonElement>(null)
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [wishlistAnim, setWishlistAnim] = useState(false)

  // ── 3D tilt on mouse move ──────────────────────────────────────
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current
    if (!card) return
    const { left, top, width, height } = card.getBoundingClientRect()
    const x = ((e.clientX - left) / width - 0.5) * 2   // -1 to 1
    const y = ((e.clientY - top) / height - 0.5) * -2  // -1 to 1
    card.style.transform = `perspective(800px) rotateY(${x * 6}deg) rotateX(${y * 5}deg) scale3d(1.025, 1.025, 1.025)`
  }
  const handleMouseLeave = () => {
    const card = cardRef.current
    if (!card) return
    card.style.transform = 'perspective(800px) rotateY(0deg) rotateX(0deg) scale3d(1, 1, 1)'
  }

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    const wasWishlisted = isWishlisted
    onToggleWishlist(book.id)
    if (!wasWishlisted && wishlistBtnRef.current) {
      fireConfetti(wishlistBtnRef.current)
      setWishlistAnim(true)
      setTimeout(() => setWishlistAnim(false), 600)
    }
  }

  const showCover = book.coverUrl && !imgError

  return (
    <div
      ref={cardRef}
      className="group relative flex flex-col rounded-2xl overflow-hidden cursor-pointer transition-all duration-300"
      style={{
        transformStyle: 'preserve-3d',
        transition: 'transform 0.15s ease-out, box-shadow 0.3s ease',
        boxShadow: isWishlisted
          ? '0 4px 20px rgba(194, 107, 56, 0.18), 0 1px 4px rgba(0,0,0,0.08)'
          : '0 2px 8px rgba(0,0,0,0.07), 0 1px 3px rgba(0,0,0,0.05)',
      }}
      onClick={() => onOpenDetails?.(book.id)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Wishlisted glow ring */}
      {isWishlisted && (
        <span className="absolute inset-0 rounded-2xl pointer-events-none z-0 animate-glow-pulse"
          style={{ boxShadow: 'inset 0 0 0 2px rgba(194,107,56,0.35)' }} />
      )}

      {/* Cover area */}
      <div className="relative overflow-hidden bg-gradient-to-b from-base-200/60 to-base-300/30"
        style={{ height: isLibraryView ? '14rem' : '16rem' }}>

        {/* Checkbox for selectable mode */}
        {selectable && (
          <label className="absolute left-2.5 top-2.5 z-20" onClick={e => e.stopPropagation()}>
            <input
              type="checkbox"
              aria-label={`Select ${book.title}`}
              className="w-5 h-5 rounded-md accent-primary cursor-pointer shadow"
              checked={selected}
              onChange={e => onSelect?.(book.id, e.target.checked)}
            />
          </label>
        )}

        {/* Cover image */}
        {showCover ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
              imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            } group-hover:scale-105`}
            style={{ objectPosition: 'center top' }}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 gap-2">
            <div className="w-10 h-14 rounded-sm flex items-center justify-center opacity-20"
              style={{ background: 'linear-gradient(135deg, #C26B38, #E8A84C)' }}>
              <BookOpenIcon className="w-5 h-5 text-white" />
            </div>
            <div className="text-[10px] text-center text-base-content/30 leading-tight line-clamp-2 px-1">{book.title}</div>
          </div>
        )}

        {/* Overlay gradient on cover for text readability (library view shows author on hover) */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Read badge */}
        {isRead && (
          <span className="absolute top-2 right-2 z-10 flex items-center gap-0.5 bg-success/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow">
            <CheckCircleIcon className="w-3 h-3" />
            Read
          </span>
        )}
      </div>

      {/* Body */}
      <div className={`flex flex-col flex-1 bg-base-100 border-t border-base-content/6 ${isLibraryView ? 'p-2 gap-1' : 'p-2.5 gap-1.5'}`}>
        <h3
          className="font-semibold text-sm leading-snug line-clamp-2 transition-colors duration-150 group-hover:text-primary"
          title={book.title}
        >
          {book.title}
        </h3>
        <p className="text-[11px] text-base-content/50 truncate-1" title={book.authors?.slice(0,2).join(', ') || 'Unknown author'}>
          {book.authors?.slice(0,2).join(', ') || 'Unknown author'}
        </p>

        {/* Divider */}
        <div className="w-full h-px bg-base-content/8 mt-0.5" />

        {/* Actions */}
        <div className="flex items-center justify-between mt-auto pt-0.5">
          {isLibraryView ? (
            <>
              <span className="text-[10px] text-base-content/40">{book.year ? `${book.year}` : ''}</span>
              <button
                className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-[10px] text-error hover:text-error/80 px-1.5 py-0.5 rounded hover:bg-error/10"
                onClick={e => { e.stopPropagation(); onDelete?.(book.id) }}
                aria-label="Remove"
              >
                <TrashIcon className="w-3 h-3" />
                Remove
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5 w-full">
              {/* Wishlist button */}
              <button
                ref={wishlistBtnRef}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium transition-all duration-200 flex-shrink-0
                  ${isWishlisted
                    ? 'bg-primary/15 text-primary hover:bg-primary/25'
                    : 'bg-base-200/60 text-base-content/50 hover:bg-base-200 hover:text-base-content'
                  } ${wishlistAnim ? 'scale-110' : 'scale-100'}`}
                onClick={handleWishlistClick}
                aria-pressed={isWishlisted}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                style={{ transition: 'transform 0.2s cubic-bezier(0.34,1.56,0.64,1), background 0.2s, color 0.2s' }}
              >
                {isWishlisted
                  ? <HeartSolid className="w-3 h-3 flex-shrink-0" />
                  : <HeartOutline className="w-3 h-3 flex-shrink-0" />
                }
                <span className="hidden sm:inline">{isWishlisted ? 'Saved' : 'Save'}</span>
              </button>

              {/* Read button */}
              <button
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium transition-all duration-200 flex-shrink-0
                  ${isRead
                    ? 'bg-success/15 text-success hover:bg-success/25'
                    : 'bg-base-200/60 text-base-content/50 hover:bg-base-200 hover:text-base-content'
                  }`}
                onClick={e => { e.stopPropagation(); onToggleRead(book.id) }}
                aria-pressed={isRead}
                aria-label={isRead ? 'Mark as unread' : 'Mark as read'}
              >
                {isRead
                  ? <CheckCircleIcon className="w-3 h-3 flex-shrink-0" />
                  : <BookmarkOutline className="w-3 h-3 flex-shrink-0" />
                }
                <span className="hidden sm:inline">{isRead ? 'Read' : 'Mark'}</span>
              </button>

              <span className="ml-auto text-[10px] text-base-content/35 flex-shrink-0">{book.year || ''}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

