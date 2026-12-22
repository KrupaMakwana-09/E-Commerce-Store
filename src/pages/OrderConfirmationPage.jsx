import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, Package, Truck, Home, ArrowRight } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatPrice } from '../data/products'

export default function OrderConfirmationPage() {
  const { orderId } = useParams()
  const { orders } = useStore()
  const order = orders.find((o) => o.id === orderId) || orders[0]

  return (
    <div className="max-w-3xl mx-auto px-6 py-16 sm:py-24">
      <div className="text-center mb-12">
        <div className="w-16 h-16 rounded-full bg-[#F4EDE0] border border-[#BFA065] flex items-center justify-center mx-auto mb-6 text-[#9A7C45]">
          <CheckCircle2 className="w-8 h-8" strokeWidth={1.4} />
        </div>
        <p className="text-[10px] uppercase tracking-[0.34em] text-[#9A7C45]">Demo Order Recorded</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
          Thank You for Your Order
        </h1>
        <p className="text-sm text-[#756F66] mt-3 max-w-md mx-auto">
          Your order preview has been saved locally. Once connected to MongoDB &amp; Razorpay,
          confirmation emails and live tracking activate automatically.
        </p>
      </div>

      {order && (
        <div className="bg-[#F3EFE9] border border-[#E4DDD2] p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#D8CFC1]">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66]">Order Reference</p>
              <p className="font-serif text-2xl text-[#121211] mt-0.5">{order.id}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#756F66]">Date</p>
              <p className="text-sm text-[#121211] mt-0.5">
                {new Date(order.date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {/* Fulfillment timeline */}
          <div className="grid grid-cols-4 gap-2 text-center py-2">
            {[
              { label: 'Confirmed', icon: CheckCircle2, active: true },
              { label: 'Packing', icon: Package, active: false },
              { label: 'Shipped', icon: Truck, active: false },
              { label: 'Delivered', icon: Home, active: false },
            ].map(({ label, icon: Icon, active }) => (
              <div key={label} className={active ? 'text-[#121211]' : 'text-[#A0988C]'}>
                <div
                  className={`w-9 h-9 rounded-full mx-auto flex items-center justify-center border mb-2 ${
                    active ? 'bg-[#121211] border-[#121211] text-[#D8C39E]' : 'border-[#CFC6B7]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <p className="text-[9px] uppercase tracking-[0.16em]">{label}</p>
              </div>
            ))}
          </div>

          <ul className="divide-y divide-[#D8CFC1] border-t border-[#D8CFC1]">
            {order.items.map((item, idx) => (
              <li key={idx} className="py-3.5 flex justify-between text-sm">
                <div>
                  <p className="font-serif text-lg text-[#121211]">{item.name}</p>
                  <p className="text-[11px] text-[#756F66]">
                    Size {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-medium text-[#121211]">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="flex justify-between items-baseline pt-4 border-t border-[#121211]">
            <span className="text-xs uppercase tracking-[0.22em] font-medium">Total Amount</span>
            <span className="font-serif text-3xl text-[#121211]">{formatPrice(order.total)}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-center gap-3 mt-10">
        <Link
          to="/women"
          className="btn-luxury px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.24em] inline-flex items-center justify-center gap-2"
        >
          Continue Shopping <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          to="/admin"
          className="px-8 py-3.5 border border-[#121211] text-[#121211] text-[10px] uppercase tracking-[0.24em] text-center"
        >
          View in Admin Dashboard
        </Link>
      </div>
    </div>
  )
}
