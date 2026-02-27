import React, { useEffect, useRef, useState } from 'react'
import { MagnifyingGlassIcon, SparklesIcon, HeartIcon, BookOpenIcon, ArrowPathIcon, RocketLaunchIcon, SunIcon, UserIcon } from '@heroicons/react/24/outline'

const FEATURES = [
  { title: 'Powerful search', desc: 'Find books by title, author or ISBN — instant results from millions of books worldwide.', Icon: MagnifyingGlassIcon, color: '#C26B38' },
  { title: 'Trending & categories', desc: 'Discover popular books and browse curated genre collections.', Icon: SparklesIcon, color: '#E8A84C' },
  { title: 'Save to wishlist', desc: 'Keep favourites in a personal wishlist with one tap — never lose a great recommendation.', Icon: HeartIcon, color: '#e05c6a' },
  { title: 'Track what you read', desc: "Mark books as 'read' and keep a complete personal reading history.", Icon: BookOpenIcon, color: '#5C8AE8' },
  { title: 'Works offline', desc: 'Wishlist & read list persist in your browser so your library is always there.', Icon: ArrowPathIcon, color: '#48B88F' },
  { title: 'Shuffle & discover', desc: 'Get surprise picks with the shuffle button for serendipitous reading.', Icon: RocketLaunchIcon, color: '#9B6BE8' },
  { title: 'Dynamic themes', desc: 'Warm light & deep dark modes for comfortable reading day or night.', Icon: SunIcon, color: '#E8A84C' },
  { title: 'Fast & accessible', desc: 'Responsive, keyboard-friendly UI optimised for all devices.', Icon: UserIcon, color: '#48B88F' },
]

function FeatureCard({ title, desc, Icon, color, index }: typeof FEATURES[0] & { index: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect() } },
      { rootMargin: '0px 0px -60px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`group flex items-start gap-4 p-5 rounded-2xl border border-base-content/8 bg-base-100/60 hover:bg-base-100 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5
        ${visible ? 'animate-slide-up opacity-100' : 'opacity-0'}`}
      style={{ animationDelay: `${index * 60}ms`, animationFillMode: 'both' }}
    >
      <div
        className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
        style={{ background: `${color}18`, boxShadow: `0 4px 12px ${color}20` }}
      >
        <Icon className="w-5 h-5" style={{ color }} aria-hidden="true" />
      </div>
      <div>
        <div className="font-semibold text-sm mb-1">{title}</div>
        <div className="text-xs text-base-content/55 leading-relaxed">{desc}</div>
      </div>
    </div>
  )
}

export default function FeaturesSection() {
  return (
    <section className="mt-14 rounded-3xl border border-base-content/8 overflow-hidden">
      {/* Header band */}
      <div className="relative px-6 py-8 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, rgba(194,107,56,0.08) 0%, rgba(232,168,76,0.06) 50%, rgba(194,107,56,0.04) 100%)' }}>
        {/* Decorative orbs */}
        <div className="ambient-orb w-48 h-48 -top-10 -right-10 bg-primary" style={{ opacity: 0.08, animationDelay: '2s' }} />
        <div className="ambient-orb w-32 h-32 bottom-0 left-10 bg-accent" style={{ opacity: 0.06 }} />

        <div className="relative max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/12 border border-primary/20 text-xs font-medium text-primary mb-3">
            <SparklesIcon className="w-3.5 h-3.5" />
            Built for readers
          </div>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold mb-2">
            Everything you need to read more
          </h3>
          <p className="text-sm text-base-content/60 leading-relaxed">
            Simple, fast, and private — no account needed. Your data stays in your browser.
          </p>
        </div>
      </div>

      {/* Feature grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 sm:p-6 bg-base-200/30">
        {FEATURES.map((f, i) => (
          <FeatureCard key={f.title} {...f} index={i} />
        ))}
      </div>
    </section>
  )
}

