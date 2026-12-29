import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { INITIAL_PRODUCTS, COUPONS as INITIAL_COUPONS } from '../data/products'
import { INITIAL_ORDERS, INITIAL_CUSTOMERS } from '../data/seedData'
import { api, IS_DEMO_MODE } from '../services/api'
import { useAuth } from './AuthContext'

const StoreContext = createContext(null)
const PRODUCTS_KEY = 'sd_products_v2'
const ORDERS_KEY = 'orders'
const COUPONS_KEY = 'sd_coupons_v1'

function readDemoValue(key, fallback, isValid = Array.isArray) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return isValid(saved) && saved.length > 0 ? saved : fallback
  } catch {
    return fallback
  }
}

function mapProduct(product) {
  const gallery = product.gallery?.length
    ? product.gallery
    : product.images?.length
      ? product.images
      : [product.image].filter(Boolean)

  return {
    ...product,
    id: String(product._id || product.id),
    gallery,
    originalPrice: product.originalPrice ?? product.price,
  }
}

function mapCoupon(coupon) {
  return {
    ...coupon,
    id: String(coupon._id || coupon.id),
    active: coupon.isActive ?? coupon.active,
    discountPercent: coupon.discountType === 'percentage' ? coupon.discountValue : coupon.discountPercent,
    minOrder: coupon.minOrderAmount ?? coupon.minOrder,
  }
}

export function StoreProvider({ children }) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [products, setProducts] = useState(() =>
    IS_DEMO_MODE ? readDemoValue(PRODUCTS_KEY, INITIAL_PRODUCTS) : []
  )
  const [productsLoading, setProductsLoading] = useState(!IS_DEMO_MODE)
  const [productsError, setProductsError] = useState('')
  const [orders, setOrders] = useState(() =>
    IS_DEMO_MODE ? readDemoValue(ORDERS_KEY, INITIAL_ORDERS, (value) => (
      Array.isArray(value) && value[0]?.id?.toString().startsWith('SD-')
    )) : []
  )
  const [coupons, setCoupons] = useState(() =>
    IS_DEMO_MODE ? readDemoValue(COUPONS_KEY, INITIAL_COUPONS) : []
  )
  const [couponsError, setCouponsError] = useState('')
  const [customers] = useState(() => (IS_DEMO_MODE ? INITIAL_CUSTOMERS : []))

  const loadProducts = useCallback(async () => {
    setProductsLoading(true)
    setProductsError('')
    try {
      const response = await api.products.getAll({
        limit: 100,
        ...(isAdmin ? { includeInactive: true } : {}),
      })
      const loadedProducts = (response.products || []).map(mapProduct)
      setProducts(loadedProducts)
      return loadedProducts
    } catch (error) {
      setProducts([])
      setProductsError(error.message || 'Could not load products.')
      throw error
    } finally {
      setProductsLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    if (!IS_DEMO_MODE) loadProducts().catch(() => {})
  }, [loadProducts])

  useEffect(() => {
    if (!IS_DEMO_MODE) return
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products))
    } catch {
      // Browser storage is only a demo-mode persistence layer.
    }
  }, [products])

  useEffect(() => {
    if (!IS_DEMO_MODE) return
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
    } catch {
      // Browser storage is only a demo-mode persistence layer.
    }
  }, [orders])

  useEffect(() => {
    if (!IS_DEMO_MODE) return
    try {
      localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons))
    } catch {
      // Browser storage is only a demo-mode persistence layer.
    }
  }, [coupons])

  useEffect(() => {
    if (IS_DEMO_MODE || !isAdmin) return
    let cancelled = false
    setCouponsError('')
    api.coupons
      .getAll()
      .then((response) => {
        if (!cancelled) setCoupons((response.coupons || []).map(mapCoupon))
      })
      .catch((error) => {
        if (!cancelled) {
          setCoupons([])
          setCouponsError(error.message || 'Could not load coupons.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  const getProductById = useCallback(
    (id) => products.find((product) => product.id === String(id)),
    [products]
  )

  const addProduct = useCallback(async (payload) => {
    if (!IS_DEMO_MODE) {
      const response = await api.products.create(payload)
      const product = mapProduct(response.product)
      setProducts((current) => [product, ...current])
      return product
    }

    const newProduct = {
      ...payload,
      id: `p-${Date.now()}`,
      sku: payload.sku || `SD-${Math.floor(1000 + Math.random() * 9000)}`,
      rating: 4.8,
      reviewCount: 0,
      gallery: [payload.image],
      colors: payload.colors?.length ? payload.colors : [{ name: 'Ivory Cream', hex: '#F3ECE0' }],
      sizes: payload.sizes?.length
        ? payload.sizes
        : payload.collection === 'kids'
          ? ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y']
          : ['XS', 'S', 'M', 'L', 'XL'],
    }
    setProducts((current) => [newProduct, ...current])
    return newProduct
  }, [])

  const updateProduct = useCallback(async (id, updates) => {
    if (!IS_DEMO_MODE) {
      const response = await api.products.update(id, updates)
      const product = mapProduct(response.product)
      setProducts((current) => current.map((item) => item.id === product.id ? product : item))
      return product
    }

    setProducts((current) => current.map((product) => (
      product.id === id ? { ...product, ...updates } : product
    )))
  }, [])

  const deleteProduct = useCallback(async (id) => {
    if (!IS_DEMO_MODE) {
      const response = await api.products.remove(id)
      const product = mapProduct(response.product)
      setProducts((current) => current.map((item) => item.id === product.id ? product : item))
      return
    }
    setProducts((current) => current.filter((product) => product.id !== id))
  }, [])

  const createOrder = useCallback((orderPayload) => {
    const orderNumber = `SD-2026-${Math.floor(1050 + Math.random() * 8900)}`
    const newOrder = {
      ...orderPayload,
      id: orderNumber,
      date: new Date().toISOString(),
      status: 'Confirmed',
    }
    setOrders((current) => [newOrder, ...current])
    return newOrder
  }, [])

  const updateOrderStatus = useCallback((orderId, status) => {
    setOrders((current) => current.map((order) => (
      order.id === orderId ? { ...order, status } : order
    )))
  }, [])

  const toggleCoupon = useCallback(async (code) => {
    if (!IS_DEMO_MODE) {
      const coupon = coupons.find((item) => item.code === code)
      if (!coupon) throw new Error('Coupon not found.')
      const response = await api.coupons.update(coupon.id, { isActive: !coupon.active })
      const updatedCoupon = mapCoupon(response.coupon)
      setCoupons((current) => current.map((item) => (
        item.id === updatedCoupon.id ? updatedCoupon : item
      )))
      return updatedCoupon
    }

    setCoupons((current) => current.map((coupon) => (
      coupon.code === code ? { ...coupon, active: !coupon.active } : coupon
    )))
  }, [coupons])

  const addCoupon = useCallback(async (coupon) => {
    if (!IS_DEMO_MODE) {
      const expiryDate = new Date()
      expiryDate.setFullYear(expiryDate.getFullYear() + 1)
      const response = await api.coupons.create({
        code: coupon.code.trim().toUpperCase(),
        description: coupon.description,
        discountType: 'percentage',
        discountValue: Number(coupon.discountPercent),
        minOrderAmount: Number(coupon.minOrder),
        expiryDate: expiryDate.toISOString(),
        isActive: true,
      })
      const createdCoupon = mapCoupon(response.coupon)
      setCoupons((current) => [createdCoupon, ...current])
      return createdCoupon
    }

    const createdCoupon = { ...coupon, code: coupon.code.toUpperCase().trim(), active: true }
    setCoupons((current) => [createdCoupon, ...current])
    return createdCoupon
  }, [])

  return (
    <StoreContext.Provider
      value={{
        products,
        productsLoading,
        productsError,
        loadProducts,
        orders,
        customers,
        coupons,
        couponsError,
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
