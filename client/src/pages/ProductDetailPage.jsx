import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Heart,
  Ruler,
  ShoppingBag,
  Zap,
  Minus,
  Plus,
  Truck,
  RefreshCw,
  ShieldCheck,
  ChevronDown,
  Star,
  ArrowLeft,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useToast } from '../context/ToastContext'
import { formatPrice, getDiscountPercent } from '../data/products'
import ProductCard from '../components/ProductCard'
import SizeGuideModal from '../components/SizeGuideModal'

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { products, productsLoading, productsError, loadProducts, getProductById } = useStore()
  const { addItem, openDrawer } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const { showToast } = useToast()

  const product = getProductById(id)

  const [activeImage, setActiveImage] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [openAccordion, setOpenAccordion] = useState('details')
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)

  useEffect(() => {
    if (product) {
      setActiveImage(product.gallery?.[0] || product.image)
      setSelectedColor(product.colors?.[0]?.name || '')
      setSelectedSize('')
    }
  }, [product])

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-28 text-center">
        <h1 className="font-serif text-4xl text-[#121211]">
          {productsLoading
            ? 'Loading the collection…'
            : productsError
              ? 'The collection could not be loaded'
              : 'Piece not found'}
        </h1>
        {!productsLoading && !productsError && (
          <p className="text-sm text-[#756F66] mt-3">
            This piece may have been archived or moved from the collection.
          </p>
        )}
        {productsError && (
          <div className="mt-3 text-sm text-[#756F66]">
            <p>{productsError}</p>
            <button
              onClick={() => loadProducts().catch(() => {})}
              className="mt-3 underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}
        <Link
          to="/women"
          className="inline-flex items-center gap-2 mt-8 px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.22em]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Shop
        </Link>
      </div>
    )
  }

  const gallery = product.gallery?.length ? product.gallery : [product.image]
  const discount = getDiscountPercent(product.price, product.originalPrice)
  const wishlisted = isWishlisted(product.id)
  const related = products.filter((p) => p.id !== product.id).slice(0, 4)

  const handleAddToBag = () => {
    if (!selectedSize) {
      showToast('Please select a size before adding to your bag.', 'error')
      return
    }
    addItem(product, { size: selectedSize, color: selectedColor, quantity })
    showToast(`${product.name} (${selectedSize}) added to your bag.`)
    openDrawer()
  }

  const handleBuyNow = () => {
    if (!selectedSize) {
      showToast('Please select a size before proceeding.', 'error')
      return
    }
    if (product.stock < quantity) {
      showToast('Requested quantity exceeds available stock.', 'error')
      return
    }
    navigate('/checkout', {
      state: {
        buyNow: {
          product,
          size: selectedSize,
          color: selectedColor || product.colors?.[0]?.name || 'Default',
          quantity,
        },
      },
    })
  }

  const handleToggleWishlist = () => {
    const added = toggleWishlist(product.id)
    showToast(added ? 'Saved to your wishlist.' : 'Removed from wishlist.', 'info')
  }

  return (
    <div className="bg-[#FAF8F5]">
      {/* Breadcrumb */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-8 pb-4">
        <nav className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#756F66]">
          <Link to="/" className="hover:text-[#121211]">Home</Link>
          <span>/</span>
          <Link to={`/${product.collection}`} className="hover:text-[#121211]">
            {product.collection}
          </Link>
          <span>/</span>
          <span className="text-[#121211] truncate max-w-[200px]">{product.name}</span>
        </nav>
      </div>

      {/* Main Layout */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          <div className="flex sm:flex-col gap-3 sm:w-24 overflow-x-auto sm:overflow-visible">
            {gallery.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(img)}
                className={`shrink-0 w-20 sm:w-full aspect-[3/4] overflow-hidden border transition-all cursor-pointer ${
                  activeImage === img ? 'border-[#121211]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover object-top" />
              </button>
            ))}
          </div>

          <div className="flex-1 aspect-[3/4] overflow-hidden bg-[#EFEAE2]">
            <img
              src={activeImage || product.image}
              alt={product.name}
              className="w-full h-full object-cover object-top transition-all duration-500"
            />
          </div>
        </div>

        {/* Details & Purchase Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start space-y-6">
          <div className="space-y-2 border-b border-[#E4DDD2] pb-6">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.26em] text-[#9A7C45] font-medium">
                {product.collection === 'kids' ? `Kids (${product.ageGroup || '1–12Y'})` : `${product.category} · ${product.subCategory}`}
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">
                SKU {product.sku}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-light text-[#121211] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center gap-1 text-[#BFA065]">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span className="text-xs font-medium text-[#121211]">{product.rating}</span>
              </div>
              <span className="text-xs text-[#756F66]">({product.reviewCount} client reviews)</span>
            </div>

            <div className="flex items-baseline gap-3 pt-3">
              <span className="text-2xl font-medium text-[#121211]">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <>
                  <span className="text-sm text-[#8E877D] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="bg-[#121211] text-[#D8C39E] text-[9px] uppercase tracking-[0.2em] px-2 py-0.5">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>
            <p className="text-[11px] text-[#756F66]">Inclusive of all taxes · Complimentary shipping above ₹2,999</p>
          </div>

          {/* Color Swatches */}
          {product.colors?.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66] mb-3">
                Color: <span className="text-[#121211] font-medium">{selectedColor}</span>
              </p>
              <div className="flex items-center gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedColor(c.name)}
                    title={c.name}
                    className={`w-8 h-8 rounded-full p-0.5 border transition-all cursor-pointer ${
                      selectedColor === c.name ? 'border-[#121211] scale-110' : 'border-transparent hover:border-[#CFC6B7]'
                    }`}
                  >
                    <span
                      className="block w-full h-full rounded-full border border-[#CFC6B7]"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66]">
                Select Size{' '}
                {selectedSize && <span className="text-[#121211] font-medium">— {selectedSize}</span>}
              </p>
              <button
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#9A7C45] hover:text-[#121211] underline underline-offset-4 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`py-3 text-xs tracking-[0.08em] border transition-all cursor-pointer ${
                    selectedSize === size
                      ? 'bg-[#121211] text-[#FAF8F5] border-[#121211]'
                      : 'border-[#CFC6B7] text-[#121211] hover:border-[#121211]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
            {product.stock <= 10 && (
              <p className="text-[11px] text-[#9A7C45] mt-2.5">
                Limited atelier stock — only {product.stock} pieces remaining.
              </p>
            )}
          </div>

          {/* Quantity & CTA Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#756F66]">Quantity</span>
              <div className="inline-flex items-center border border-[#CFC6B7]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-xs">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleAddToBag}
                className="btn-luxury flex-1 py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.26em] font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" strokeWidth={1.6} /> Add to Bag
              </button>
              <button
                onClick={handleBuyNow}
                className="flex-1 py-4 border border-[#121211] text-[#121211] hover:bg-[#F3EFE9] text-[11px] uppercase tracking-[0.26em] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 text-[#9A7C45]" strokeWidth={1.6} /> Buy Now
              </button>
              <button
                onClick={handleToggleWishlist}
                aria-label="Toggle wishlist"
                className={`w-14 border flex items-center justify-center transition-colors cursor-pointer ${
                  wishlisted
                    ? 'bg-[#F4EDE0] border-[#BFA065] text-[#9A7C45]'
                    : 'border-[#121211] text-[#121211] hover:bg-[#F3EFE9]'
                }`}
              >
                <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {/* Service highlights */}
          <div className="grid grid-cols-3 gap-2 py-4 border-y border-[#E4DDD2] text-center">
            <div className="space-y-1">
              <Truck className="w-4 h-4 mx-auto text-[#9A7C45]" strokeWidth={1.5} />
              <p className="text-[9px] uppercase tracking-[0.14em] text-[#5B554C]">Free Ship ₹2,999+</p>
            </div>
            <div className="space-y-1">
              <RefreshCw className="w-4 h-4 mx-auto text-[#9A7C45]" strokeWidth={1.5} />
              <p className="text-[9px] uppercase tracking-[0.14em] text-[#5B554C]">7-Day Exchange</p>
            </div>
            <div className="space-y-1">
              <ShieldCheck className="w-4 h-4 mx-auto text-[#9A7C45]" strokeWidth={1.5} />
              <p className="text-[9px] uppercase tracking-[0.14em] text-[#5B554C]">Quality Checked</p>
            </div>
          </div>

          {/* Accordions */}
          <div className="divide-y divide-[#E4DDD2]">
            {[
              {
                key: 'details',
                title: 'Editorial Notes',
                body: product.description,
              },
              {
                key: 'fabric',
                title: 'Fabric, Fit & Care',
                body: (
                  <ul className="space-y-1.5 text-xs text-[#4F4A43]">
                    <li><strong>Composition:</strong> {product.fabric}</li>
                    <li><strong>Fit:</strong> {product.fit}</li>
                    <li><strong>Care:</strong> {product.care}</li>
                    <li><strong>Occasion:</strong> {product.occasion}</li>
                  </ul>
                ),
              },
              {
                key: 'delivery',
                title: 'Shipping & Demo Notice',
                body: 'Dispatched within 24–48 business hours in signature ivory packaging. Note: this storefront runs in Demo Mode — backend, inventory sync, and live payment processing are prepared for Express & MongoDB integration.',
              },
            ].map((item) => {
              const isOpen = openAccordion === item.key
              return (
                <div key={item.key} className="py-4">
                  <button
                    onClick={() => setOpenAccordion(isOpen ? '' : item.key)}
                    className="w-full flex items-center justify-between text-[11px] uppercase tracking-[0.22em] font-medium text-[#121211] cursor-pointer"
                  >
                    {item.title}
                    <ChevronDown
                      className={`w-4 h-4 text-[#9A7C45] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pt-3 text-sm text-[#4F4A43] leading-relaxed animate-fade-in">
                      {item.body}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 border-t border-[#E4DDD2]">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#9A7C45]">Complete the Look</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#121211] mt-1">
              You May Also Adore
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>

      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        defaultTab={product.collection === 'kids' ? 'kids' : 'women'}
      />
    </div>
  )
}
