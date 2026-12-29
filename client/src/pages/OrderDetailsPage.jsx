import { useState, useEffect } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { api, IS_DEMO_MODE } from '../services/api'
import { openRazorpayCheckout } from '../utils/razorpayCheckout'
import { formatPrice } from '../data/products'

const TIMELINE_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered']
const CANCELLABLE = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery']

export default function OrderDetailsPage() {
  const { id } = useParams()
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth()
  const { orders: demoOrders, updateOrderStatus } = useStore()
  const { showToast } = useToast()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [retryingPayment, setRetryingPayment] = useState(false)
  const [refunding, setRefunding] = useState(false)

  useEffect(() => {
    if (IS_DEMO_MODE) {
      setOrder(demoOrders.find((o) => o.id === id) || null)
      setLoading(false)
      return
    }
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    api.orders
      .getById(id)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false))
  }, [id, isAuthenticated, demoOrders])

  if (!IS_DEMO_MODE && !authLoading && !isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-xs uppercase tracking-[0.2em] text-[#756F66]">
        Loading order details...
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#121211]">Order not found</h1>
        <Link
          to="/orders"
          className="inline-block mt-6 px-7 py-3 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em]"
        >
          Back to My Orders
        </Link>
      </div>
    )
  }

  const addr = order.shippingAddress || order.customer || {}
  const currentStepIdx = TIMELINE_STEPS.indexOf(order.status)
  const canCancel = CANCELLABLE.includes(order.status)
  const canRetryPayment =
    !IS_DEMO_MODE &&
    order.paymentMethod !== 'cod' &&
    order.paymentStatus !== 'Paid' &&
    order.status !== 'Cancelled'
  const canAdminRefund =
    !IS_DEMO_MODE &&
    isAdmin &&
    order.status === 'Cancelled' &&
    ['Paid', 'Refund Pending'].includes(order.paymentStatus)

  const handleRetryPayment = async () => {
    setRetryingPayment(true)
    let rzpOrder
    try {
      rzpOrder = await api.payments.createOrder(order._id || order.id)
      const rzpResponse = await openRazorpayCheckout({
        keyId: rzpOrder.keyId,
        razorpayOrderId: rzpOrder.razorpayOrderId,
        amountPaise: rzpOrder.amountPaise,
        currency: rzpOrder.currency,
        orderNumber: rzpOrder.orderNumber,
        customer: addr,
      })
      const verified = await api.payments.verify({
        orderId: order._id || order.id,
        ...rzpResponse,
      })
      setOrder(verified.order)
      showToast('Payment verified successfully!')
    } catch (err) {
      if (rzpOrder?.razorpayOrderId) {
        await api.payments
          .recordFailure({
            razorpay_order_id: rzpOrder.razorpayOrderId,
            orderId: order._id || order.id,
            reason: err.message,
          })
          .catch(() => {})
      }
      showToast(err.message || 'Payment retry failed.', 'error')
    } finally {
      setRetryingPayment(false)
    }
  }

  const handleAdminRefund = async () => {
    setRefunding(true)
    try {
      const res = await api.payments.initiateRefund(order._id || order.id, order.cancellationReason)
      setOrder(res.order)
      showToast(res.message)
    } catch (err) {
      showToast(err.message || 'Could not initiate refund.', 'error')
    } finally {
      setRefunding(false)
    }
  }

  const handleCancel = async (e) => {
    e.preventDefault()
    if (!cancelReason.trim()) {
      showToast('Please provide a cancellation reason.', 'error')
      return
    }
    setCancelling(true)
    if (IS_DEMO_MODE) {
      updateOrderStatus(order.id, 'Cancelled')
      setOrder((prev) => ({ ...prev, status: 'Cancelled', cancellationReason: cancelReason }))
      setCancelling(false)
      showToast('Order cancelled.', 'info')
      return
    }
    try {
      const res = await api.orders.cancel(order._id || order.id, cancelReason)
      setOrder(res.order)
      showToast(res.message || 'Order cancelled and stock restored.')
    } catch (err) {
      showToast(err.message || 'Could not cancel order.', 'error')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-14 sm:py-20 space-y-10">
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#756F66] hover:text-[#121211]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Orders
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD2]">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#9A7C45]">Order Details</p>
          <h1 className="font-serif text-4xl text-[#121211] mt-1">{order.orderNumber || order.id}</h1>
          <p className="text-xs text-[#756F66] mt-1">
            Placed on{' '}
            {new Date(order.orderDate || order.createdAt || order.date).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        <span className="px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] border border-[#BFA065] bg-[#F4EDE0] text-[#9A7C45] w-fit">
          {order.status}
        </span>
      </div>

      {/* Tracking Timeline */}
      {order.status === 'Cancelled' ? (
        <div className="p-5 bg-rose-50 border border-rose-200 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900">
            <p className="font-semibold uppercase tracking-[0.16em]">Order Cancelled</p>
            {order.cancellationReason && <p className="mt-1">Reason: {order.cancellationReason}</p>}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 py-4 border-b border-[#E4DDD2]">
          {TIMELINE_STEPS.map((step, idx) => {
            const done = idx <= currentStepIdx
            return (
              <div key={step} className="text-center space-y-1.5">
                <div
                  className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center border ${
                    done
                      ? 'bg-[#121211] border-[#121211] text-[#D8C39E]'
                      : 'border-[#CFC6B7] text-[#A0988C]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <p className={`text-[9px] uppercase tracking-[0.14em] ${done ? 'text-[#121211] font-medium' : 'text-[#A0988C]'}`}>
                  {step}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {/* Items */}
      <div className="bg-[#F3EFE9] border border-[#E4DDD2] p-6 space-y-4">
        <h2 className="text-xs uppercase tracking-[0.22em] font-semibold">Ordered Pieces</h2>
        <ul className="divide-y divide-[#D8CFC1]">
          {(order.items || []).map((item, idx) => (
            <li key={idx} className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {item.image && (
                  <img src={item.image} alt={item.name} className="w-16 h-20 object-cover object-top bg-[#EFEAE2]" />
                )}
                <div>
                  <p className="font-serif text-lg text-[#121211]">{item.name}</p>
                  <p className="text-xs text-[#756F66]">
                    Size: {item.size} · Color: {item.color} · Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-medium text-sm text-[#121211]">
                {formatPrice(item.itemSubtotal ?? (item.unitPrice || item.price) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#D8CFC1] text-xs">
          <div className="space-y-1 text-[#5B554C]">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#756F66] font-semibold mb-2">
              Shipping Address
            </p>
            <p className="text-[#121211] font-medium">{addr.fullName}</p>
            <p>{addr.addressLine1 || addr.address}</p>
            <p>
              {addr.city}, {addr.state} {addr.postalCode}
            </p>
            <p>{addr.phone} · {addr.email}</p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-[#5B554C]">
              <span>Subtotal</span><span>{formatPrice(order.subtotal)}</span>
            </div>
            {(order.couponDiscount > 0 || order.discount > 0) && (
              <div className="flex justify-between text-[#9A7C45]">
                <span>Coupon {order.couponCode ? `(${order.couponCode})` : ''}</span>
                <span>−{formatPrice(order.couponDiscount || order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5B554C]">
              <span>Shipping</span>
              <span>{(order.shippingCharges ?? order.shipping) === 0 ? 'Complimentary' : formatPrice(order.shippingCharges ?? order.shipping)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[#121211]">
              <span className="uppercase tracking-[0.2em] font-medium">Total</span>
              <span className="font-serif text-2xl text-[#121211]">{formatPrice(order.total)}</span>
            </div>
            <p className="text-[11px] text-[#756F66] uppercase tracking-[0.14em]">
              Payment: {order.paymentMethod} · {order.paymentStatus || 'Pending'}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {canRetryPayment && (
                <button
                  type="button"
                  onClick={handleRetryPayment}
                  disabled={retryingPayment}
                  className="px-5 py-2.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.2em] cursor-pointer disabled:opacity-60"
                >
                  {retryingPayment ? 'Processing...' : 'Retry Payment'}
                </button>
              )}
              {canAdminRefund && (
                <button
                  type="button"
                  onClick={handleAdminRefund}
                  disabled={refunding}
                  className="px-5 py-2.5 border border-[#121211] text-[#121211] text-[10px] uppercase tracking-[0.2em] hover:bg-[#121211] hover:text-[#FAF8F5] cursor-pointer disabled:opacity-60"
                >
                  {refunding ? 'Initiating Refund...' : 'Initiate Razorpay Refund'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {canCancel && (
        <form onSubmit={handleCancel} className="border border-[#E4DDD2] p-6 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.22em] font-semibold text-[#121211]">
            Cancel Order
          </h3>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..."
              className="flex-1 px-4 py-2.5 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
            />
            <button
              type="submit"
              disabled={cancelling}
              className="px-6 py-2.5 bg-rose-700 text-white text-[10px] uppercase tracking-[0.2em] cursor-pointer disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
