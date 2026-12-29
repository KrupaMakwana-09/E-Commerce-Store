import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag, Zap } from 'lucide-react'
import { formatPrice, getDiscountPercent } from '../data/products'
import { useWishlist } from '../context/WishlistContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'

export default function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist } = useWishlist()
  const { addItem, openDrawer } = useCart()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)

  const wishlisted = isWishlisted(product.id)
  const discount = getDiscountPercent(product.price, product.originalPrice)

  const handleWishlist = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const added = toggleWishlist(product.id)
    showToast(
      added ? `${product.name} saved to wishlist.` : `${product.name} removed from wishlist.`,
      'info'
    )
  }

  const handleQuickAdd = (e, size) => {
    e.preventDefault()
    e.stopPropagation()
    addItem(product, { size, color: product.colors?.[0]?.name })
    showToast(`Added ${product.name} (${size}) to your bag.`)
    openDrawer()
  }

  const handleBuyNow = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (product.stock <= 0) {
      showToast('This piece is currently out of stock.', 'error')
      return
    }
    navigate('/checkout', {
      state: {
        buyNow: {
          product,
          size: product.sizes?.[0] || 'M',
          color: product.colors?.[0]?.name || 'Default',
          quantity: 1,
        },
      },
    })
  }

  return (
    <article
      className="group flex flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image Frame — Luxury 3:4 Portrait */}
      <Link
        to={`/product/${product.id}`}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-[#EFEAE2]"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
        />

        {/* Subtle warm veil on hover */}
        <div
          className={`absolute inset-0 bg-[#121211]/10 transition-opacity duration-500 ${
            hovered ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5 items-start">
          {product.badge && (
            <span className="bg-[#FAF8F5]/92 backdrop-blur-sm text-[#121211] text-[9px] uppercase tracking-[0.22em] font-medium px-2.5 py-1 border border-[#E4DDD2]/80">
              {product.badge}
            </span>
          )}
          {discount > 0 && (
            <span className="bg-[#121211] text-[#D8C39E] text-[9px] uppercase tracking-[0.2em] font-medium px-2 py-0.5">
              −{discount}%
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm transition-all duration-300 cursor-pointer ${
            wishlisted
              ? 'bg-[#121211] text-[#D8C39E]'
              : 'bg-[#FAF8F5]/88 text-[#121211] hover:bg-[#121211] hover:text-[#FAF8F5]'
          }`}
        >
          <Heart className="w-4 h-4" strokeWidth={1.6} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Quick Add Size Drawer on Hover */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] bg-[#FAF8F5]/95 backdrop-blur-md border-t border-[#E4DDD2] p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] uppercase tracking-[0.22em] text-[#756F66] flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" /> Quick Add Size
            </span>
            {product.ageGroup && (
              <span className="text-[9px] uppercase tracking-[0.15em] text-[#9A7C45]">
                {product.ageGroup}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {product.sizes.slice(0, 6).map((size) => (
              <button
                key={size}
                onClick={(e) => handleQuickAdd(e, size)}
                className="flex-1 min-w-[38px] py-1.5 text-[10px] tracking-[0.1em] border border-[#D8CFC1] text-[#121211] hover:bg-[#121211] hover:text-[#FAF8F5] hover:border-[#121211] transition-colors cursor-pointer"
              >
                {size}
              </button>
            ))}
          </div>
          <button
            onClick={handleBuyNow}
            className="mt-2 w-full py-1.5 bg-[#121211] text-[#FAF8F5] text-[9px] uppercase tracking-[0.22em] hover:bg-[#32302C] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <Zap className="w-3 h-3 text-[#D8C39E]" /> Buy Now
          </button>
        </div>
      </Link>

      {/* Product Metadata */}
      <div className="pt-4 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#9A7C45] font-medium">
            {product.collection === 'kids'
              ? `Kids · ${product.subCategory}`
              : `${product.category} · ${product.subCategory}`}
          </span>
          {/* Color dots */}
          {product.colors?.length > 0 && (
            <div className="flex items-center gap-1">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-2.5 h-2.5 rounded-full border border-[#CFC6B7]"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="font-serif text-lg sm:text-[19px] leading-snug text-[#121211] group-hover:text-[#9A7C45] transition-colors"
        >
          {product.name}
        </Link>

        <div className="flex items-baseline gap-2.5">
          <span className="text-sm font-medium text-[#121211] tracking-wide">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice > product.price && (
            <span className="text-xs text-[#8E877D] line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
