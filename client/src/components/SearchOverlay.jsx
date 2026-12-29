import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Search, X, ArrowUpRight } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatPrice } from '../data/products'

const POPULAR_TERMS = ['Anarkali', 'Blazer', 'Slip Dress', 'Linen', 'Kids', 'Festive']

export default function SearchOverlay({ isOpen, onClose }) {
  const [query, setQuery] = useState('')
  const { products } = useStore()

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', onKey)
    }
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products.slice(0, 4)
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    )
  }, [query, products])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-[#FAF8F5]/98 backdrop-blur-md animate-fade-in">
      <div className="max-w-5xl w-full mx-auto px-6 pt-10 pb-12 flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between mb-10">
          <span className="text-[11px] uppercase tracking-[0.28em] text-[#9A7C45]">
            Search Select Dresses
          </span>
          <button
            onClick={onClose}
            className="p-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-6 h-6" strokeWidth={1.4} />
          </button>
        </div>

        {/* Input */}
        <div className="flex items-center gap-4 border-b border-[#121211] pb-4">
          <Search className="w-6 h-6 text-[#756F66] shrink-0" strokeWidth={1.4} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dresses, anarkali, blazer, kids..."
            className="w-full bg-transparent font-serif text-3xl sm:text-4xl text-[#121211] placeholder:text-[#B5AEA2] outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-[11px] uppercase tracking-[0.2em] text-[#756F66] hover:text-[#121211] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Quick suggestions */}
        <div className="flex flex-wrap items-center gap-2 mt-6 mb-10">
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#756F66] mr-2">
            Trending:
          </span>
          {POPULAR_TERMS.map((term) => (
            <button
              key={term}
              onClick={() => setQuery(term)}
              className="text-[11px] uppercase tracking-[0.16em] px-3 py-1.5 border border-[#E4DDD2] hover:border-[#BFA065] hover:text-[#9A7C45] transition-colors cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Results */}
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#756F66] mb-5">
            {query ? `${results.length} matching piece${results.length === 1 ? '' : 's'}` : 'Curated Suggestions'}
          </p>
          {results.length === 0 ? (
            <div className="py-16 text-center border border-[#E4DDD2] bg-[#F3EFE9]/50">
              <p className="font-serif text-2xl text-[#121211]">No pieces found for "{query}"</p>
              <p className="text-sm text-[#756F66] mt-2">
                Try searching for "Anarkali", "Slip Dress", "Linen", or "Kids".
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {results.map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.id}`}
                  onClick={onClose}
                  className="group"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-[#EFEAE2] mb-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7C45]">
                    {item.collection === 'kids' ? 'Kids 1–12Y' : item.category}
                  </p>
                  <h4 className="font-serif text-base text-[#121211] mt-0.5 flex items-center justify-between gap-1 group-hover:text-[#9A7C45] transition-colors">
                    <span className="truncate">{item.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h4>
                  <p className="text-xs text-[#32302C] mt-0.5">{formatPrice(item.price)}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
