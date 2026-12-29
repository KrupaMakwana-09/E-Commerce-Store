import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Package, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { api, IS_DEMO_MODE } from '../services/api'
import { formatPrice } from '../data/products'

export default function MyOrdersPage() {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { orders: demoOrders } = useStore()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (IS_DEMO_MODE) {
      setOrders(demoOrders)
      setLoading(false)
      return
    }
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    api.orders
      .getAll()
      .then((res) => setOrders(res.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [isAuthenticated, demoOrders])

  if (!IS_DEMO_MODE && !authLoading && !isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-14 sm:py-20 min-h-[72vh]">
      <div className="text-center mb-12">
        <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45]">Client Atelier</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
          My Orders
        </h1>
      </div>

      {loading ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-[#756F66] py-16">
          Loading your orders...
        </p>
      ) : orders.length === 0 ? (
        <div className="max-w-md mx-auto text-center py-20 px-6 border border-[#E4DDD2] bg-[#F3EFE9]/40">
          <Package className="w-9 h-9 text-[#BFA065] mx-auto mb-4" strokeWidth={1.3} />
          <h2 className="font-serif text-3xl text-[#121211]">No orders placed yet</h2>
          <p className="text-sm text-[#756F66] mt-2">
            Your placed orders and live delivery tracking will appear here.
          </p>
          <Link
            to="/women"
            className="inline-block mt-7 px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.24em]"
          >
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const id = order._id || order.id
            const num = order.orderNumber || order.id
            const date = order.orderDate || order.createdAt || order.date
            return (
              <div key={id} className="border border-[#E4DDD2] bg-[#FAF8F5] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4DDD2]">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#756F66]">Order Number</p>
                    <p className="font-serif text-2xl text-[#121211]">{num}</p>
                    <p className="text-xs text-[#756F66] mt-0.5">
                      {new Date(date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="px-3 py-1 text-[10px] uppercase tracking-[0.16em] border border-[#D8C39E] bg-[#F4EDE0] text-[#9A7C45]">
                      {order.status}
                    </span>
                    <span className="px-3 py-1 text-[10px] uppercase tracking-[0.16em] border border-[#E4DDD2] text-[#5B554C]">
                      Payment: {order.paymentStatus || 'Pending'}
                    </span>
                    <span className="font-serif text-2xl text-[#121211] ml-2">
                      {formatPrice(order.total)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-x-auto">
                    {(order.items || []).slice(0, 4).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 shrink-0">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-16 object-cover object-top bg-[#EFEAE2]"
                          />
                        )}
                        <div className="text-xs">
                          <p className="font-medium text-[#121211] max-w-[160px] truncate">{item.name}</p>
                          <p className="text-[11px] text-[#756F66]">
                            {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Link
                    to={`/orders/${id}`}
                    className="inline-flex items-center gap-2 px-6 py-2.5 border border-[#121211] text-[10px] uppercase tracking-[0.2em] hover:bg-[#121211] hover:text-[#FAF8F5] transition-colors shrink-0 w-fit"
                  >
                    View Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
