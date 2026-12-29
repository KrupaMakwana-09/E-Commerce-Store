import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { INITIAL_PRODUCTS, COUPONS as INITIAL_COUPONS } from '../data/products'
import { INITIAL_ORDERS, INITIAL_CUSTOMERS } from '../data/seedData'

const StoreContext = createContext(null)
const PRODUCTS_KEY = 'sd_products_v2'
const ORDERS_KEY = 'orders'
const COUPONS_KEY = 'sd_coupons_v1'

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY))
      return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_PRODUCTS
    } catch {
      return INITIAL_PRODUCTS
    }
  })

  const [orders, setOrders] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ORDERS_KEY))
      if (Array.isArray(saved) && saved.length > 0 && saved[0]?.id?.toString().startsWith('SD-')) {
        return saved
      }
      return INITIAL_ORDERS
    } catch {
      return INITIAL_ORDERS
    }
  })

  const [coupons, setCoupons] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COUPONS_KEY))
      return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_COUPONS
    } catch {
      return INITIAL_COUPONS
    }
  })

  const [customers] = useState(INITIAL_CUSTOMERS)

  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products))
    } catch {
      // ignore
    }
  }, [products])

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
    } catch {
      // ignore
    }
  }, [orders])

  useEffect(() => {
    try {
      localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons))
    } catch {
      // ignore
    }
  }, [coupons])

  const getProductById = useCallback(
    (id) => products.find((p) => p.id === id),
    [products]
  )

  const addProduct = useCallback((payload) => {
    const newProduct = {
      ...payload,
      id: `p-${Date.now()}`,
      sku: payload.sku || `SD-${Math.floor(1000 + Math.random() * 9000)}`,
      rating: 4.8,
      reviewCount: 0,
      gallery: [payload.image],
      colors: payload.colors?.length
        ? payload.colors
        : [{ name: 'Ivory Cream', hex: '#F3ECE0' }],
      sizes: payload.sizes?.length
        ? payload.sizes
        : payload.collection === 'kids'
        ? ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y']
        : ['XS', 'S', 'M', 'L', 'XL'],
    }
    setProducts((prev) => [newProduct, ...prev])
    return newProduct
  }, [])

  const updateProduct = useCallback((id, updates) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)))
  }, [])

  const deleteProduct = useCallback((id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const createOrder = useCallback((orderPayload) => {
    const orderNumber = `SD-2026-${Math.floor(1050 + Math.random() * 8900)}`
    const newOrder = {
      ...orderPayload,
      id: orderNumber,
      date: new Date().toISOString(),
      status: 'Confirmed',
    }
    setOrders((prev) => [newOrder, ...prev])
    return newOrder
  }, [])

  const updateOrderStatus = useCallback((orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)))
  }, [])

  const toggleCoupon = useCallback((code) => {
    setCoupons((prev) =>
      prev.map((c) => (c.code === code ? { ...c, active: !c.active } : c))
    )
  }, [])

  const addCoupon = useCallback((coupon) => {
    setCoupons((prev) => [
      { ...coupon, code: coupon.code.toUpperCase().trim(), active: true },
      ...prev,
    ])
  }, [])

  return (
    <StoreContext.Provider
      value={{
        products,
        orders,
        customers,
        coupons,
        getProductById,
        addProduct,
        updateProduct,
        deleteProduct,
        createOrder,
        updateOrderStatus,
        toggleCoupon,
        addCoupon,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => useContext(StoreContext)
