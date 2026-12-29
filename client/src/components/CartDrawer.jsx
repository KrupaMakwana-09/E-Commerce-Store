import { Link } from 'react-router-dom'
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../data/products'

export default function CartDrawer() {
  const {
    items,
    subtotal,
    discount,
    shipping,
    total,
    amountForFreeShipping,
    freeShippingThreshold,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart()

  if (!isDrawerOpen) return null

  const progress = Math.min(100, Math.round(((subtotal - discount) / freeShippingThreshold) * 100))

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div
        className="absolute inset-0 bg-[#121211]/45 backdrop-blur-[2px] animate-fade-in"
        onClick={closeDrawer}
      />

      <aside className="relative w-full max-w-md bg-[#FAF8F5] h-full shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E4DDD2]">
          <div>
            <h2 className="font-serif text-2xl text-[#121211]">Shopping Bag</h2>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66] mt-0.5">
              {items.reduce((s, i) => s + i.quantity, 0)} piece(s) selected
            </p>
          </div>
          <button
            onClick={closeDrawer}
            className="p-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer"
            aria-label="Close shopping bag"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {items.length > 0 && (
          <div className="px-6 py-3.5 bg-[#F3EFE9] border-b border-[#E4DDD2]">
            <p className="text-[11px] tracking-[0.06em] text-[#32302C] mb-2">
              {amountForFreeShipping > 0
                ? `Add ${formatPrice(amountForFreeShipping)} more for complimentary shipping.`
                : 'You have unlocked complimentary atelier shipping.'}
            </p>
            <div className="h-[3px] w-full bg-[#E4DDD2] overflow-hidden">
              <div
                className="h-full bg-[#BFA065] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full border border-[#E4DDD2] flex items-center justify-center text-[#BFA065] mb-5">
                <ShoppingBag className="w-6 h-6" strokeWidth={1.4} />
              </div>
              <h3 className="font-serif text-2xl text-[#121211]">Your bag is empty</h3>
              <p className="text-sm text-[#756F66] mt-2 max-w-[240px]">
                Discover refined silhouettes across Women's Western, Ethnic, and Kids wear.
              </p>
              <Link
                to="/women"
                onClick={closeDrawer}
                className="mt-7 px-7 py-3.5 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.22em] hover:bg-[#32302C] transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4DDD2]">
              {items.map((item) => (
                <li key={item.key} className="py-4 flex gap-4">
                  <Link
                    to={`/product/${item.productId}`}
                    onClick={closeDrawer}
                    className="w-20 h-26 shrink-0 overflow-hidden bg-[#EFEAE2]"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.productId}`}
                          onClick={closeDrawer}
                          className="font-serif text-base leading-snug text-[#121211] hover:text-[#9A7C45]"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.key)}
                          className="text-[#9E968B] hover:text-rose-700 transition-colors cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#756F66] mt-1">
                        Size: <span className="text-[#121211]">{item.size}</span> · {item.color}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#D8CFC1]">
                        <button
                          onClick={() => updateQuantity(item.key, -1)}
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.key, 1)}
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium text-[#121211]">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E4DDD2] bg-[#FAF8F5] space-y-3">
            <div className="flex justify-between text-xs text-[#756F66]">
              <span>Subtotal</span>
              <span className="text-[#121211]">{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-xs text-[#9A7C45]">
                <span>Promo Savings</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-[#756F66]">
              <span>Shipping</span>
              <span className="text-[#121211]">
                {shipping === 0 ? 'Complimentary' : formatPrice(shipping)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[#E4DDD2]">
              <span className="text-xs uppercase tracking-[0.2em] font-medium">Estimated Total</span>
              <span className="font-serif text-2xl text-[#121211]">{formatPrice(total)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="py-3 text-center border border-[#121211] text-[#121211] text-[10px] uppercase tracking-[0.2em] hover:bg-[#F3EFE9] transition-colors"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={closeDrawer}
                className="btn-luxury py-3 text-center bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.2em] inline-flex items-center justify-center gap-1.5"
              >
                Checkout <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
