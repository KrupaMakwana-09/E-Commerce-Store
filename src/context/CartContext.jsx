import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { api, IS_DEMO_MODE } from '../services/api'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)
const CART_KEY = 'cart'
const FREE_SHIPPING_THRESHOLD = 2999

function mapServerCartItems(serverItems = []) {
  return serverItems.map((i) => ({
    key: i.id || `${i.productId}__${i.size}__${i.color}`,
    itemId: i.id,
    productId: i.productId,
    sku: i.product?.sku,
    name: i.product?.name || i.name,
    price: i.unitPrice ?? i.regularPrice,
    originalPrice: i.regularPrice,
    image: i.product?.image || i.image,
    collection: i.product?.collection,
    category: i.product?.category,
    size: i.size,
    color: i.color,
    quantity: i.quantity,
    stock: i.product?.stock,
  }))
}

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const useBackend = !IS_DEMO_MODE && isAuthenticated

  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY))
      return Array.isArray(saved) ? saved.filter((i) => i && i.productId && typeof i.price === 'number') : []
    } catch {
      return []
    }
  })
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (useBackend) return
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [items, useBackend])

  const refreshCart = useCallback(async () => {
    if (!useBackend) return
    try {
      setLoading(true)
      const res = await api.cart.get()
      setItems(mapServerCartItems(res.items))
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false)
    }
  }, [useBackend])

  // Sync guest items into DB cart upon sign-in, or fetch DB cart
  useEffect(() => {
    if (!useBackend) return
    let cancelled = false

    async function hydrate() {
      setLoading(true)
      try {
        let guestItems = []
        try {
          const saved = JSON.parse(localStorage.getItem(CART_KEY))
          if (Array.isArray(saved)) guestItems = saved
        } catch {
          guestItems = []
        }

        const res =
          guestItems.length > 0
            ? await api.cart.sync(
                guestItems.map((g) => ({
                  productId: g.productId,
                  size: g.size,
                  color: g.color,
                  quantity: g.quantity,
                }))
              )
            : await api.cart.get()

        if (!cancelled) {
          setItems(mapServerCartItems(res.items))
          if (guestItems.length > 0) localStorage.removeItem(CART_KEY)
        }
      } catch {
        // ignore if token expired
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [useBackend])

  const addItem = useCallback(
    async (product, { size, color, quantity = 1 } = {}) => {
      const chosenSize = size || product.sizes?.[0] || 'M'
      const chosenColor = color || product.colors?.[0]?.name || 'Default'

      if (useBackend) {
        const res = await api.cart.add({
          productId: product.id || product._id,
          size: chosenSize,
          color: chosenColor,
          quantity,
        })
        setItems(mapServerCartItems(res.items))
        return res
      }

      const key = `${product.id}__${chosenSize}__${chosenColor}`
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key)
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(10, i.quantity + quantity) } : i
          )
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            sku: product.sku,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.image,
            collection: product.collection,
            category: product.category,
            size: chosenSize,
            color: chosenColor,
            quantity,
          },
        ]
      })
      return null
    },
    [useBackend]
  )

  const updateQuantity = useCallback(
    async (key, delta) => {
      if (useBackend) {
        const target = items.find((i) => i.key === key)
        if (!target) return
        const nextQty = target.quantity + delta
        const res =
          nextQty <= 0
            ? await api.cart.removeItem(target.itemId || key)
            : await api.cart.updateItem(target.itemId || key, nextQty)
        setItems(mapServerCartItems(res.items))
        return
      }

      setItems((prev) =>
        prev
          .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
          .filter((i) => i.quantity > 0)
      )
    },
    [useBackend, items]
  )

  const removeItem = useCallback(
    async (key) => {
      if (useBackend) {
        const target = items.find((i) => i.key === key)
        const res = await api.cart.removeItem(target?.itemId || key)
        setItems(mapServerCartItems(res.items))
        return
      }
      setItems((prev) => prev.filter((i) => i.key !== key))
    },
    [useBackend, items]
  )

  const clearCart = useCallback(async () => {
    if (useBackend) {
      await api.cart.clear()
    }
    setItems([])
    setAppliedCoupon(null)
  }, [useBackend])

  const applyCouponCode = useCallback(
    async (rawCode, localCoupons = []) => {
      const code = String(rawCode || '').trim().toUpperCase()
      if (!code) return { ok: false, message: 'Please enter a coupon code.' }

      if (useBackend) {
        try {
          const res = await api.coupons.validate(code, false)
          setAppliedCoupon({
            code: res.code,
            description: res.description,
            discountType: res.discountType,
            discountValue: res.discountValue,
            couponDiscount: res.couponDiscount,
          })
          return { ok: true, message: res.message, couponDiscount: res.couponDiscount }
        } catch (err) {
          return { ok: false, message: err.message || 'Invalid or expired coupon.' }
        }
      }

      const match = localCoupons.find((c) => c.code === code && c.active)
      if (!match) {
        return { ok: false, message: 'Invalid or inactive promo code. Try SELECT10 or LUXE20.' }
      }
      const currentSubtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
      if (currentSubtotal < match.minOrder) {
        return { ok: false, message: `Minimum order of ₹${match.minOrder} required for ${code}.` }
      }
      setAppliedCoupon(match)
      return { ok: true, message: `${code} applied — ${match.discountPercent}% savings unlocked!` }
    },
    [useBackend, items]
  )

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
    let discount = 0
    if (appliedCoupon) {
      if (typeof appliedCoupon.couponDiscount === 'number') {
        discount = Math.min(subtotal, appliedCoupon.couponDiscount)
      } else if (subtotal >= (appliedCoupon.minOrder || 0)) {
        discount = Math.round((subtotal * appliedCoupon.discountPercent) / 100)
      }
    }
    const discountedSubtotal = Math.max(0, subtotal - discount)
    const shipping = subtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 199
    const total = discountedSubtotal + shipping
    const amountForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal)

    return {
      subtotal,
      itemCount,
      discount,
      shipping,
      total,
      amountForFreeShipping,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    }
  }, [items, appliedCoupon])

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        ...totals,
        appliedCoupon,
        setAppliedCoupon,
        applyCouponCode,
        refreshCart,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
