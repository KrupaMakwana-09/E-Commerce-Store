import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'

const CartContext = createContext(null)
const CART_KEY = 'cart'
const FREE_SHIPPING_THRESHOLD = 2999

export function CartProvider({ children }) {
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

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [items])

  const addItem = useCallback((product, { size, color, quantity = 1 } = {}) => {
    const chosenSize = size || product.sizes?.[0] || 'M'
    const chosenColor = color || product.colors?.[0]?.name || 'Default'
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
  }, [])

  const updateQuantity = useCallback((key, delta) => {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    )
  }, [])

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setAppliedCoupon(null)
  }, [])

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
    let discount = 0
    if (appliedCoupon && subtotal >= appliedCoupon.minOrder) {
      discount = Math.round((subtotal * appliedCoupon.discountPercent) / 100)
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
        ...totals,
        appliedCoupon,
        setAppliedCoupon,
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
