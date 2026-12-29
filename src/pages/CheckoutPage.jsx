import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import {
  CreditCard,
  Smartphone,
  Banknote,
  Lock,
  Info,
  ArrowLeft,
  MapPin,
  Plus,
  Edit3,
  Trash2,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { api, IS_DEMO_MODE } from '../services/api'
import { openRazorpayCheckout } from '../utils/razorpayCheckout'
import { formatPrice } from '../data/products'

const EMPTY_ADDRESS = {
  fullName: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  addressType: 'Home',
  isDefault: false,
}

export default function CheckoutPage() {
  const { items: cartItems, subtotal: cartSubtotal, discount: cartDiscount, shipping: cartShipping, total: cartTotal, appliedCoupon, clearCart } = useCart()
  const { user, isAuthenticated } = useAuth()
  const { createOrder } = useStore()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const buyNow = location.state?.buyNow || null
  const isBuyNow = Boolean(buyNow?.product)
  const useBackend = !IS_DEMO_MODE && isAuthenticated

  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [showAddressForm, setShowAddressForm] = useState(true)
  const [editingAddressId, setEditingAddressId] = useState(null)

  const [form, setForm] = useState({
    ...EMPTY_ADDRESS,
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })
  const [paymentMethod, setPaymentMethod] = useState('upi')
  const [submitting, setSubmitting] = useState(false)
  const [idempotencyKey] = useState(() => `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`)

  useEffect(() => {
    if (!useBackend) return
    api.addresses
      .getAll()
      .then((res) => {
        const list = res.addresses || []
        setSavedAddresses(list)
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0]
          setSelectedAddressId(def._id)
          setShowAddressForm(false)
        }
      })
      .catch(() => {})
  }, [useBackend])

  const checkoutItems = useMemo(() => {
    if (isBuyNow) {
      const p = buyNow.product
      return [
        {
          key: `buynow-${p.id || p._id}`,
          productId: p.id || p._id,
          name: p.name,
          image: p.image,
          size: buyNow.size || p.sizes?.[0] || 'M',
          color: buyNow.color || p.colors?.[0]?.name || 'Default',
          quantity: buyNow.quantity || 1,
          price: p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price,
        },
      ]
    }
    return cartItems
  }, [isBuyNow, buyNow, cartItems])

  const summary = useMemo(() => {
    if (!isBuyNow) {
      return {
        subtotal: cartSubtotal,
        discount: cartDiscount,
        shipping: cartShipping,
        total: cartTotal,
      }
    }
    const sub = checkoutItems.reduce((s, i) => s + i.price * i.quantity, 0)
    const ship = sub >= 2999 || sub === 0 ? 0 : 199
    return { subtotal: sub, discount: 0, shipping: ship, total: sub + ship }
  }, [isBuyNow, checkoutItems, cartSubtotal, cartDiscount, cartShipping, cartTotal])

  if (checkoutItems.length === 0) {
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

  const update = (k) => (e) =>
    setForm((prev) => ({
      ...prev,
      [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }))

  const handleSaveAddress = async () => {
    if (!useBackend) return
    try {
      const res = editingAddressId
        ? await api.addresses.update(editingAddressId, form)
        : await api.addresses.create(form)
      const listRes = await api.addresses.getAll()
      const list = listRes.addresses || []
      setSavedAddresses(list)
      setSelectedAddressId(res.address._id)
      setShowAddressForm(false)
      setEditingAddressId(null)
      showToast(editingAddressId ? 'Address updated.' : 'Address saved.')
    } catch (err) {
      showToast(err.message || 'Could not save address.', 'error')
    }
  }

  const handleDeleteAddress = async (addrId) => {
    try {
      await api.addresses.remove(addrId)
      const remaining = savedAddresses.filter((a) => a._id !== addrId)
      setSavedAddresses(remaining)
      if (selectedAddressId === addrId) {
        setSelectedAddressId(remaining[0]?._id || '')
        if (remaining.length === 0) setShowAddressForm(true)
      }
      showToast('Address removed.', 'info')
    } catch (err) {
      showToast(err.message || 'Could not remove address.', 'error')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return

    if (useBackend) {
      if (!selectedAddressId && (!form.fullName || !form.email || !form.phone || !form.addressLine1 || !form.city || !form.postalCode)) {
        showToast('Please select or complete a shipping address.', 'error')
        return
      }
      setSubmitting(true)
      try {
        const payload = {
          mode: isBuyNow ? 'buy_now' : 'cart',
          ...(isBuyNow
            ? {
                buyNowItem: {
                  productId: checkoutItems[0].productId,
                  size: checkoutItems[0].size,
                  color: checkoutItems[0].color,
                  quantity: checkoutItems[0].quantity,
                },
              }
            : {}),
          ...(selectedAddressId && !showAddressForm
            ? { addressId: selectedAddressId }
            : { shippingAddress: form }),
          couponCode: !isBuyNow ? appliedCoupon?.code || null : null,
          paymentMethod,
        }

        const res = await api.checkout.placeOrder(payload, idempotencyKey)
        if (!isBuyNow) {
          await clearCart()
        }

        if (paymentMethod === 'cod') {
          showToast(res.message || 'Order placed successfully!')
          navigate(`/order-confirmation/${res.order._id}`, { state: { order: res.order } })
          return
        }

        // Online payment via Razorpay
        let rzpOrder
        try {
          rzpOrder = await api.payments.createOrder(res.order._id)
          const rzpResponse = await openRazorpayCheckout({
            keyId: rzpOrder.keyId,
            razorpayOrderId: rzpOrder.razorpayOrderId,
            amountPaise: rzpOrder.amountPaise,
            currency: rzpOrder.currency,
            orderNumber: rzpOrder.orderNumber,
            customer: res.order.shippingAddress,
          })
          const verified = await api.payments.verify({
            orderId: res.order._id,
            ...rzpResponse,
          })
          showToast('Payment verified & order confirmed!')
          navigate(`/order-confirmation/${res.order._id}`, {
            state: { order: verified.order || res.order },
          })
        } catch (payErr) {
          if (rzpOrder?.razorpayOrderId) {
            await api.payments
              .recordFailure({
                razorpay_order_id: rzpOrder.razorpayOrderId,
                orderId: res.order._id,
                reason: payErr.message,
              })
              .catch(() => {})
          }
          showToast(payErr.message || 'Payment incomplete. You can retry from Order Details.', 'error')
          navigate(`/orders/${res.order._id}`)
        }
      } catch (err) {
        showToast(err.message || 'Could not place order.', 'error')
      } finally {
        setSubmitting(false)
      }
      return
    }

    // Demo Mode fallback
    if (!form.fullName || !form.email || !form.phone || !form.addressLine1 || !form.city || !form.postalCode) {
      showToast('Please complete all required shipping details.', 'error')
      return
    }
    setSubmitting(true)
    const newOrder = createOrder({
      orderType: isBuyNow ? 'buy_now' : 'cart',
      customer: { ...form, address: form.addressLine1 },
      shippingAddress: form,
      items: checkoutItems.map((i) => ({
        productId: i.productId,
        name: i.name,
        image: i.image,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        price: i.price,
      })),
      subtotal: summary.subtotal,
      discount: summary.discount,
      shipping: summary.shipping,
      total: summary.total,
      paymentMethod,
      paymentStatus: 'Pending',
    })
    if (!isBuyNow) {
      clearCart()
    }
    setSubmitting(false)
    showToast(`Order ${newOrder.id} placed successfully!`)
    navigate(`/order-confirmation/${newOrder.id}`, { state: { order: newOrder } })
  }

  return (
    <div className="bg-[#FAF8F5] min-h-screen py-12 sm:py-16">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
        <Link
          to={isBuyNow ? `/product/${checkoutItems[0].productId}` : '/cart'}
          className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#756F66] hover:text-[#121211] mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {isBuyNow ? 'Return to Piece' : 'Return to Bag'}
        </Link>

        {IS_DEMO_MODE && (
          <div className="mb-8 p-4 bg-[#F4EDE0] border border-[#BFA065]/50 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#9A7C45] shrink-0 mt-0.5" />
            <p className="text-xs text-[#32302C] leading-relaxed">
              <strong>Demo Checkout UI:</strong> Orders are saved in local storage. Configure{' '}
              <code>VITE_API_BASE_URL</code> and sign in to use live MongoDB inventory &amp; order placement.
            </p>
          </div>
        )}

        <div className="flex items-baseline justify-between mb-10">
          <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211]">
            {isBuyNow ? 'Express Buy Now Checkout' : 'Checkout'}
          </h1>
          {isBuyNow && (
            <span className="text-[10px] uppercase tracking-[0.22em] px-3 py-1 bg-[#F4EDE0] border border-[#BFA065] text-[#9A7C45]">
              Bag Items Preserved
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-7 space-y-10">
            {/* Shipping Section */}
            <section className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#121211]">
                <h2 className="text-xs uppercase tracking-[0.24em] font-semibold">
                  01 · Shipping Address
                </h2>
                {useBackend && savedAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddressId(null)
                      setForm({ ...EMPTY_ADDRESS, fullName: user?.fullName || '', email: user?.email || '', phone: user?.phone || '' })
                      setShowAddressForm((v) => !v)
                    }}
                    className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-[#9A7C45] hover:text-[#121211] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {showAddressForm ? 'Use Saved Address' : 'Add New Address'}
                  </button>
                )}
              </div>

              {useBackend && savedAddresses.length > 0 && !showAddressForm && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {savedAddresses.map((addr) => (
                    <label
                      key={addr._id}
                      className={`p-4 border cursor-pointer transition-colors relative ${
                        selectedAddressId === addr._id
                          ? 'border-[#121211] bg-[#F3EFE9]'
                          : 'border-[#E4DDD2] hover:border-[#BFA065]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={selectedAddressId === addr._id}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="mt-1 accent-[#121211]"
                        />
                        <div className="text-xs space-y-1 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-[#121211] flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#9A7C45]" /> {addr.fullName}
                            </span>
                            <span className="text-[9px] uppercase tracking-[0.16em] px-2 py-0.5 border border-[#CFC6B7] text-[#756F66]">
                              {addr.addressType}
                            </span>
                          </div>
                          <p className="text-[#5B554C]">{addr.addressLine1}</p>
                          <p className="text-[#5B554C]">
                            {addr.city}, {addr.state} {addr.postalCode}
                          </p>
                          <p className="text-[#756F66]">{addr.phone}</p>
                          <div className="flex gap-3 pt-1">
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.preventDefault()
                                setEditingAddressId(addr._id)
                                setForm({ ...EMPTY_ADDRESS, ...addr })
                                setShowAddressForm(true)
                              }}
                              className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-[#9A7C45] cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.preventDefault()
                                handleDeleteAddress(addr._id)
                              }}
                              className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {(!useBackend || showAddressForm || savedAddresses.length === 0) && (
                <div className="space-y-4">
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
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">Address Line 1 *</label>
                    <input required value={form.addressLine1} onChange={update('addressLine1')} placeholder="Apartment, suite, street" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">City *</label>
                      <input required value={form.city} onChange={update('city')} placeholder="Mumbai" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">State *</label>
                      <input required value={form.state} onChange={update('state')} placeholder="Maharashtra" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.18em] text-[#756F66] mb-1.5">PIN Code *</label>
                      <input required value={form.postalCode} onChange={update('postalCode')} placeholder="400050" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                    </div>
                  </div>
                  {useBackend && (
                    <button
                      type="button"
                      onClick={handleSaveAddress}
                      className="px-5 py-2.5 border border-[#121211] text-[10px] uppercase tracking-[0.2em] hover:bg-[#121211] hover:text-[#FAF8F5] transition-colors cursor-pointer"
                    >
                      {editingAddressId ? 'Update Saved Address' : 'Save Address to Profile'}
                    </button>
                  )}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-xs uppercase tracking-[0.24em] font-semibold pb-3 border-b border-[#121211]">
                02 · Payment Method
              </h2>
              {[
                { id: 'upi', label: 'UPI (GPay, PhonePe, Paytm)', icon: Smartphone, note: 'Gateway integration ready (Razorpay in Module 6)' },
                { id: 'card', label: 'Credit / Debit Card', icon: CreditCard, note: 'Encrypted card checkout' },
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

          <aside className="lg:col-span-5">
            <div className="bg-[#F3EFE9] border border-[#E4DDD2] p-6 sm:p-8 lg:sticky lg:top-28 space-y-6">
              <h2 className="font-serif text-2xl text-[#121211] pb-4 border-b border-[#D8CFC1]">
                Order Summary
              </h2>

              <ul className="space-y-4 max-h-72 overflow-y-auto pr-1">
                {checkoutItems.map((item) => (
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
                  <span>Subtotal</span><span>{formatPrice(summary.subtotal)}</span>
                </div>
                {summary.discount > 0 && (
                  <div className="flex justify-between text-[#9A7C45]">
                    <span>Savings {appliedCoupon?.code ? `(${appliedCoupon.code})` : ''}</span>
                    <span>−{formatPrice(summary.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5B554C]">
                  <span>Shipping</span><span>{summary.shipping === 0 ? 'Complimentary' : formatPrice(summary.shipping)}</span>
                </div>
                <div className="flex justify-between items-baseline pt-4 border-t border-[#121211]">
                  <span className="uppercase tracking-[0.2em] font-medium">Total</span>
                  <span className="font-serif text-3xl text-[#121211]">{formatPrice(summary.total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" /> {submitting ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  )
}
