import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { CreditCard, Smartphone, Banknote, Lock, Info, ArrowLeft } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { formatPrice } from '../data/products'

export default function CheckoutPage() {
  const { items, subtotal, discount, shipping, total, clearCart } = useCart()
  const { user } = useAuth()
  const { createOrder } = useStore()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
  })
  const [paymentMethod, setPaymentMethod] = useState('upi')

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#121211]">Your bag is empty</h1>
        <p className="text-sm text-[#756F66] mt-3">
          Add pieces from our Women's or Kids collection before proceeding to checkout.
        </p>
        <Link
          to="/women"
          className="inline-block mt-8 px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.24em]"
        >
          Browse Collection
        </Link>
      </div>
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.fullName || !form.email || !form.phone || !form.address || !form.city || !form.postalCode) {
      showToast('Please complete all required shipping details.', 'error')
      return
    }
    const newOrder = createOrder({
      customer: form,
      items: items.map((i) => ({
        productId: i.productId,
        name: i.name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        price: i.price,
      })),
      subtotal,
      discount,
      shipping,
      total,
      paymentMethod,
    })
    clearCart()
    showToast(`Demo order ${newOrder.id} recorded successfully!`)
    navigate(`/order-confirmation/${newOrder.id}`)
  }

  const update = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }))

  return (
    <div className="bg-[#FAF8F5] min-h-screen py-12 sm:py-16">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
        <Link
          to="/cart"
          className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#756F66] hover:text-[#121211] mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Bag
        </Link>

        <div className="mb-8 p-4 bg-[#F4EDE0] border border-[#BFA065]/50 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#9A7C45] shrink-0 mt-0.5" />
          <p className="text-xs text-[#32302C] leading-relaxed">
            <strong>Demo Checkout UI:</strong> No real payment is charged and no external gateway
            is connected. Submitting saves a preview order into your browser's local storage so
            you can inspect it in Order Confirmation and the Admin Dashboard.
          </p>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mb-10">
          Checkout
        </h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left: Forms */}
          <div className="lg:col-span-7 space-y-10">
            <section className="space-y-5">
              <h2 className="text-xs uppercase tracking-[0.24em] font-semibold pb-3 border-b border-[#121211]">
                01 · Shipping Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">Full Name *</label>
                  <input required value={form.fullName} onChange={update('fullName')} placeholder="Ananya Sharma" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">Phone Number *</label>
                  <input required type="tel" value={form.phone} onChange={update('phone')} placeholder="+91 98201 44512" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">Email Address *</label>
                <input required type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">Street Address *</label>
                <input required value={form.address} onChange={update('address')} placeholder="Apartment, suite, landmark" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">City *</label>
                  <input required value={form.city} onChange={update('city')} placeholder="Mumbai" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">State</label>
                  <input value={form.state} onChange={update('state')} placeholder="Maharashtra" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">PIN Code *</label>
                  <input required value={form.postalCode} onChange={update('postalCode')} placeholder="400050" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-xs uppercase tracking-[0.24em] font-semibold pb-3 border-b border-[#121211]">
                02 · Payment Method (UI Preview)
              </h2>
              {[
                { id: 'upi', label: 'UPI (GPay, PhonePe, Paytm)', icon: Smartphone, note: 'Gateway integration ready (Razorpay/Cashfree)' },
                { id: 'card', label: 'Credit / Debit Card', icon: CreditCard, note: 'UI preview only — do not enter real card details' },
                { id: 'cod', label: 'Cash on Delivery', icon: Banknote, note: 'Pay in cash or UPI upon delivery' },
              ].map(({ id, label, icon: Icon, note }) => (
                <label
                  key={id}
                  className={`flex items-start gap-4 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === id
                      ? 'border-[#121211] bg-[#F3EFE9]'
                      : 'border-[#E4DDD2] hover:border-[#BFA065]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === id}
                    onChange={() => setPaymentMethod(id)}
                    className="mt-1 accent-[#121211]"
                  />
                  <Icon className="w-5 h-5 text-[#9A7C45] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="text-sm font-medium text-[#121211]">{label}</p>
                    <p className="text-[11px] text-[#756F66] mt-0.5">{note}</p>
                  </div>
                </label>
              ))}
            </section>
          </div>

          {/* Right: Summary */}
          <aside className="lg:col-span-5">
            <div className="bg-[#F3EFE9] border border-[#E4DDD2] p-6 sm:p-8 lg:sticky lg:top-28 space-y-6">
              <h2 className="font-serif text-2xl text-[#121211] pb-4 border-b border-[#D8CFC1]">
                Order Summary
              </h2>

              <ul className="space-y-4 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li key={item.key} className="flex gap-3">
                    <img src={item.image} alt={item.name} className="w-16 h-20 object-cover object-top bg-[#EFEAE2]" />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-base leading-snug text-[#121211] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#756F66]">{item.size} · {item.color} · Qty {item.quantity}</p>
                      <p className="text-xs font-medium mt-1">{formatPrice(item.price * item.quantity)}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5 text-xs border-t border-[#D8CFC1] pt-4">
                <div className="flex justify-between text-[#5B554C]">
                  <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#9A7C45]">
                    <span>Savings</span><span>−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5B554C]">
                  <span>Shipping</span><span>{shipping === 0 ? 'Complimentary' : formatPrice(shipping)}</span>
                </div>
                <div className="flex justify-between items-baseline pt-4 border-t border-[#121211]">
                  <span className="uppercase tracking-[0.2em] font-medium">Total</span>
                  <span className="font-serif text-3xl text-[#121211]">{formatPrice(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" /> Place Demo Order
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  )
}
