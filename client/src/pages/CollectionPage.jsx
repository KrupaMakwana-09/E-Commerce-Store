import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X, Search } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import ProductCard from '../components/ProductCard'
import { formatPrice } from '../data/products'

const CONFIG = {
  women: {
    eyebrow: "Women's Collection",
    title: 'Western & Ethnic Couture',
    subtitle:
      'Refined silhouettes designed for effortless poise — from tailored European linen and satin eveningwear to hand-finished ivory chikankari.',
    tabs: [
      { id: 'all', label: 'All Women' },
      { id: 'western', label: 'Western Wear' },
      { id: 'ethnic', label: 'Ethnic Wear' },
    ],
  },
  kids: {
    eyebrow: 'Kids Atelier · Ages 1–12',
    title: 'Heirloom Little Wardrobe',
    subtitle:
      'Soft, breathable cotton and linen occasionwear crafted in calm ivory, sand, and champagne palettes for ages 1 to 12 years.',
    tabs: [
      { id: 'all', label: 'All Ages (1–12Y)' },
      { id: 'girls', label: 'Girls' },
      { id: 'boys', label: 'Boys' },
      { id: 'festive', label: 'Sibling Sets' },
    ],
  },
  new: {
    eyebrow: 'Winter 2026 Release',
    title: 'New Arrivals',
    subtitle:
      'Freshly curated drops from our Western, Ethnic, and Kids studios — limited quantities tailored in timeless neutral tones.',
    tabs: [
      { id: 'all', label: 'All New In' },
      { id: 'women', label: 'Women' },
      { id: 'kids', label: 'Kids' },
    ],
  },
  offers: {
    eyebrow: 'Seasonal Privileges',
    title: 'Curated Offers',
    subtitle:
      'Limited-time privileges across best-selling silhouettes. Apply SELECT10, LUXE20, or KIDS15 at checkout for extra savings.',
    tabs: [
      { id: 'all', label: 'All Offers' },
      { id: 'women', label: 'Women' },
      { id: 'kids', label: 'Kids' },
    ],
  },
}

const WOMEN_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const KIDS_SIZES = ['1-2Y', '3-4Y', '5-6Y', '7-8Y', '9-10Y', '11-12Y']

export default function CollectionPage({ mode = 'women' }) {
  const { products, productsLoading, productsError, loadProducts } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const meta = CONFIG[mode] || CONFIG.women

  const initialCat = searchParams.get('category') || 'all'
  const [activeTab, setActiveTab] = useState(initialCat)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [maxPrice, setMaxPrice] = useState(10000)
  const [sortBy, setSortBy] = useState('featured')
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    setActiveTab(searchParams.get('category') || 'all')
    setSelectedSize('')
    setSearchTerm('')
  }, [mode, searchParams])

  const handleTabChange = (tabId) => {
    setActiveTab(tabId)
    if (tabId === 'all') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: tabId }, { replace: true })
    }
  }

  const baseList = useMemo(() => {
    if (mode === 'women') return products.filter((p) => p.collection === 'women')
    if (mode === 'kids') return products.filter((p) => p.collection === 'kids')
    if (mode === 'new') return products.filter((p) => p.isNewArrival)
    if (mode === 'offers') return products.filter((p) => p.isOffer || (p.originalPrice && p.originalPrice > p.price))
    return products
  }, [products, mode])

  const filtered = useMemo(() => {
    let list = [...baseList]

    if (activeTab !== 'all') {
      if (mode === 'women' || mode === 'kids') {
        list = list.filter((p) => p.category === activeTab)
      } else {
        list = list.filter((p) => p.collection === activeTab)
      }
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase()
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subCategory.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
    }

    if (selectedSize) {
      list = list.filter((p) => p.sizes?.includes(selectedSize))
    }

    list = list.filter((p) => p.price <= maxPrice)

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (sortBy === 'newest') list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival))

    return list
  }, [baseList, activeTab, mode, searchTerm, selectedSize, maxPrice, sortBy])

  const availableSizes = mode === 'kids' ? KIDS_SIZES : WOMEN_SIZES
  const activeFilterCount = (selectedSize ? 1 : 0) + (maxPrice < 10000 ? 1 : 0) + (searchTerm ? 1 : 0)

  const clearFilters = () => {
    setSelectedSize('')
    setMaxPrice(10000)
    setSearchTerm('')
    handleTabChange('all')
    setSortBy('featured')
  }

  return (
    <div className="bg-[#FAF8F5] min-h-screen">
      {/* Editorial Collection Header */}
      <section className="border-b border-[#E4DDD2] bg-[#F3EFE9]/60">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 sm:py-18 text-center">
          <p className="text-[10px] uppercase tracking-[0.34em] text-[#9A7C45] font-medium">
            {meta.eyebrow}
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl font-light text-[#121211] mt-3">
            {meta.title}
          </h1>
          <p className="text-sm text-[#5B554C] max-w-xl mx-auto mt-4 leading-relaxed">
            {meta.subtitle}
          </p>

          {/* Category Tabs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {meta.tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`px-5 py-2.5 text-[10px] uppercase tracking-[0.22em] border transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#121211] text-[#FAF8F5] border-[#121211]'
                    : 'bg-transparent text-[#32302C] border-[#D8CFC1] hover:border-[#121211]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-8 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E4DDD2]/80">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#D8CFC1] text-[10px] uppercase tracking-[0.2em] hover:border-[#121211] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
          <span className="text-xs text-[#756F66]">
            {filtered.length} piece{filtered.length === 1 ? '' : 's'}
          </span>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="text-[10px] uppercase tracking-[0.18em] text-[#9A7C45] underline underline-offset-4 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {productsError ? (
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 text-center text-sm text-rose-700">
            {productsError}{' '}
            <button onClick={() => loadProducts().catch(() => {})} className="underline underline-offset-4">
              Try again
            </button>
          </div>
        ) : !productsLoading && filtered.length === 0 ? (
          <p className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 text-center text-sm text-[#756F66]">
            No pieces match this collection yet.
          </p>
        ) : null}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#756F66] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by keyword..."
              className="pl-9 pr-3 py-2 text-xs bg-transparent border border-[#D8CFC1] focus:border-[#121211] outline-none w-full sm:w-52"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#D8CFC1] focus:border-[#121211] outline-none cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {filtersOpen && (
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-6 bg-[#F3EFE9]/50 border-b border-[#E4DDD2] animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66] mb-3">
                {mode === 'kids' ? 'Age Size (1–12Y)' : 'Size'}
              </p>
              <div className="flex flex-wrap gap-2">
                {availableSizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(selectedSize === s ? '' : s)}
                    className={`px-3 py-1.5 text-[10px] tracking-[0.12em] border transition-colors cursor-pointer ${
                      selectedSize === s
                        ? 'bg-[#121211] text-[#FAF8F5] border-[#121211]'
                        : 'border-[#CFC6B7] text-[#32302C] hover:border-[#121211]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66]">Max Price</p>
                <span className="text-xs font-medium text-[#121211]">{formatPrice(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={2000}
                max={10000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#BFA065] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#756F66] mt-1">
                <span>₹2,000</span>
                <span>₹10,000</span>
              </div>
            </div>

            <div className="flex md:justify-end items-start">
              <button
                onClick={() => setFiltersOpen(false)}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#32302C] hover:text-[#121211] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Close Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Grid */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 pb-24">
        {filtered.length === 0 ? (
          <div className="py-24 text-center border border-[#E4DDD2] bg-[#F3EFE9]/40">
            <h3 className="font-serif text-3xl text-[#121211]">No matching pieces</h3>
            <p className="text-sm text-[#756F66] mt-2">
              Adjust your size, price, or search filters to explore the collection.
            </p>
            <button
              onClick={clearFilters}
              className="mt-6 px-7 py-3 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.24em] cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
