import { Link } from 'react-router-dom'
import { Heart, Trash2, ShoppingBag } from 'lucide-react'
import { useWishlist } from '../context/WishlistContext'
import { useStore } from '../context/StoreContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { formatPrice } from '../data/products'

export default function WishlistPage() {
  const { wishlistIds, wishlistProducts, removeFromWishlist, moveToCart } = useWishlist()
  const { products } = useStore()
  const { addItem, refreshCart, openDrawer } = useCart()
  const { showToast } = useToast()

  const saved =
    wishlistProducts.length > 0
      ? wishlistProducts.map((p) => ({ ...p, id: p.id || p._id }))
      : products.filter((p) => wishlistIds.includes(p.id))

  const moveToBag = async (product) => {
    const pid = product.id || product._id
    const res = await moveToCart(pid, {
      size: product.sizes?.[0] || 'M',
      color: product.colors?.[0]?.name || 'Ivory',
    })
    if (res) {
      await refreshCart()
    } else {
      await addItem(product, {
        size: product.sizes?.[0] || 'M',
        color: product.colors?.[0]?.name || 'Ivory',
      })
      await removeFromWishlist(pid)
    }
    showToast(`${product.name} moved to your bag.`)
    openDrawer()
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 sm:py-20 min-h-[70vh]">
      <div className="text-center mb-14">
        <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45]">Saved Curation</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
          Your Wishlist
        </h1>
        <p className="text-xs text-[#756F66] mt-2">{saved.length} saved piece(s)</p>
      </div>

      {saved.length === 0 ? (
        <div className="max-w-md mx-auto text-center py-20 px-6 border border-[#E4DDD2] bg-[#F3EFE9]/40">
          <Heart className="w-8 h-8 text-[#BFA065] mx-auto mb-4" strokeWidth={1.3} />
          <h2 className="font-serif text-3xl text-[#121211]">No saved pieces yet</h2>
          <p className="text-sm text-[#756F66] mt-2">
            Tap the heart icon on any piece to curate your personal Select Dresses edit.
          </p>
          <Link
            to="/women"
            className="inline-block mt-7 px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.24em]"
          >
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {saved.map((product) => (
            <div key={product.id} className="group border border-[#E4DDD2] bg-[#FAF8F5] flex flex-col">
              <Link to={`/product/${product.id}`} className="aspect-[3/4] overflow-hidden bg-[#EFEAE2] relative">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <button
                  onClick={(e) => {
                    e.preventDefault()
                    removeFromWishlist(product.id)
                    showToast('Removed from wishlist.', 'info')
                  }}
                  aria-label="Remove from wishlist"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#FAF8F5]/90 flex items-center justify-center text-[#32302C] hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7C45]">
                    {product.collection === 'kids' ? 'Kids 1–12Y' : product.category}
                  </p>
                  <Link
                    to={`/product/${product.id}`}
                    className="font-serif text-lg text-[#121211] block mt-0.5 hover:text-[#9A7C45]"
                  >
                    {product.name}
                  </Link>
                  <p className="text-sm font-medium mt-1">{formatPrice(product.price)}</p>
                </div>
                <button
                  onClick={() => moveToBag(product)}
                  className="w-full py-2.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em] hover:bg-[#32302C] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Move to Bag
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
