import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { formatPrice } from '../data/products'

export default function CartPage() {
  const {
    items,
    subtotal,
    discount,
    shipping,
    total,
    appliedCoupon,
    setAppliedCoupon,
    applyCouponCode,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart()
  const { coupons } = useStore()
  const { showToast } = useToast()
  const [promoInput, setPromoInput] = useState('')
  const [applyingPromo, setApplyingPromo] = useState(false)

  const handleApplyPromo = async (e) => {
    e.preventDefault()
    setApplyingPromo(true)
    const res = await applyCouponCode(promoInput, coupons)
    setApplyingPromo(false)
    if (!res.ok) {
      showToast(res.message, 'error')
      return
    }
    showToast(res.message)
    setPromoInput('')
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 sm:py-20 min-h-[72vh]">
      <div className="text-center mb-12">
        <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45]">Atelier Bag</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
          Shopping Bag
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="max-w-md mx-auto text-center py-20 px-6 border border-[#E4DDD2] bg-[#F3EFE9]/40">
          <ShoppingBag className="w-9 h-9 text-[#BFA065] mx-auto mb-4" strokeWidth={1.3} />
          <h2 className="font-serif text-3xl text-[#121211]">Your shopping bag is empty</h2>
          <p className="text-sm text-[#756F66] mt-2">
            Explore our latest Women's Western, Ethnic couture, and Kids collections.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Link
              to="/women"
              className="px-7 py-3.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em]"
            >
              Shop Women
            </Link>
            <Link
              to="/kids"
              className="px-7 py-3.5 border border-[#121211] text-[#121211] text-[10px] uppercase tracking-[0.22em]"
            >
              Shop Kids
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Items List */}
          <div className="lg:col-span-8">
            <div className="hidden sm:grid grid-cols-12 text-[10px] uppercase tracking-[0.22em] text-[#756F66] pb-3 border-b border-[#121211]">
              <span className="col-span-6">Piece</span>
              <span className="col-span-3 text-center">Quantity</span>
              <span className="col-span-3 text-right">Total</span>
            </div>

            <ul className="divide-y divide-[#E4DDD2]">
              {items.map((item) => (
                <li key={item.key} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-6 flex gap-4">
                    <Link to={`/product/${item.productId}`} className="w-24 aspect-[3/4] bg-[#EFEAE2] shrink-0 overflow-hidden">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover object-top" />
                    </Link>
                    <div className="flex flex-col justify-center">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7C45]">
                        {item.collection === 'kids' ? 'Kids 1–12Y' : item.category}
                      </p>
                      <Link
                        to={`/product/${item.productId}`}
                        className="font-serif text-xl text-[#121211] hover:text-[#9A7C45]"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-[#756F66] mt-1">
                        Size: {item.size} · Color: {item.color}
                      </p>
                      <p className="text-xs text-[#32302C] mt-1">{formatPrice(item.price)} each</p>
                      <button
                        onClick={() => removeItem(item.key)}
                        className="mt-3 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-[#756F66] hover:text-rose-700 w-fit cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-3 flex sm:justify-center">
                    <div className="inline-flex items-center border border-[#D8CFC1]">
                      <button
                        onClick={() => updateQuantity(item.key, -1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.key, 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-3 sm:text-right font-medium text-base text-[#121211]">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4">
            <div className="bg-[#F3EFE9] border border-[#E4DDD2] p-6 sm:p-8 lg:sticky lg:top-28 space-y-6">
              <h2 className="font-serif text-2xl text-[#121211] pb-4 border-b border-[#D8CFC1]">
                Order Summary
              </h2>

              <form onSubmit={handleApplyPromo} className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] text-[#756F66] flex items-center gap-1.5">
                  <Tag className="w-3 h-3" /> Privilege Code
                </label>
                <div className="flex">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="SELECT10 / LUXE20"
                    className="flex-1 px-3 py-2.5 text-xs bg-[#FAF8F5] border border-[#CFC6B7] outline-none uppercase"
                  />
                  <button
                    type="submit"
                    disabled={applyingPromo}
                    className="px-4 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.2em] cursor-pointer disabled:opacity-60"
                  >
                    {applyingPromo ? '...' : 'Apply'}
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-[#9A7C45] pt-1">
                    <span>
                      Applied: {appliedCoupon.code} (
                      {appliedCoupon.discountPercent
                        ? `${appliedCoupon.discountPercent}% off`
                        : formatPrice(discount)}
                      )
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      className="underline text-[#756F66] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </form>

              <div className="space-y-3 text-xs border-t border-[#D8CFC1] pt-4">
                <div className="flex justify-between text-[#5B554C]">
                  <span>Subtotal</span>
                  <span className="text-[#121211] font-medium">{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#9A7C45]">
                    <span>Privilege Savings</span>
                    <span>−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5B554C]">
                  <span>Shipping</span>
                  <span className="text-[#121211]">
                    {shipping === 0 ? 'Complimentary' : formatPrice(shipping)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-4 border-t border-[#121211]">
                  <span className="uppercase tracking-[0.2em] font-medium">Total</span>
                  <span className="font-serif text-3xl text-[#121211]">{formatPrice(total)}</span>
                </div>
              </div>

              <Link
                to="/checkout"
                className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] flex items-center justify-center gap-2"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] pt-1">
                <Link to="/women" className="text-[#756F66] hover:text-[#121211] underline underline-offset-4">
                  Continue Shopping
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[#756F66] hover:text-rose-700 cursor-pointer"
                >
                  Clear Bag
                </button>
              </div>

              <p className="text-[10px] text-[#756F66] text-center leading-relaxed">
                Demo Mode Preview: Checkout simulates an order locally without processing real payments.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
