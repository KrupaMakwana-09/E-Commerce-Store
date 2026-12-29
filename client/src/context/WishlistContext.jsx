import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api, IS_DEMO_MODE } from '../services/api'
import { useAuth } from './AuthContext'

const WishlistContext = createContext(null)
const STORAGE_KEY = 'sd_wishlist'

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const useBackend = !IS_DEMO_MODE && isAuthenticated

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []
    } catch {
      return []
    }
  })
  const [wishlistProducts, setWishlistProducts] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (useBackend) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistIds))
    } catch {
      // ignore
    }
  }, [wishlistIds, useBackend])

  useEffect(() => {
    if (!useBackend) {
      setWishlistProducts([])
      return
    }
    let cancelled = false
    setLoading(true)
    api.wishlist
      .get()
      .then((res) => {
        if (cancelled) return
        const products = res.products || []
        setWishlistProducts(products)
        setWishlistIds(products.map((p) => p._id || p.id))
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [useBackend])

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  )

  const toggleWishlist = useCallback(
    async (productId) => {
      if (useBackend) {
        const currentlySaved = wishlistIds.includes(productId)
        const res = currentlySaved
          ? await api.wishlist.remove(productId)
          : await api.wishlist.add(productId)
        const products = res.products || []
        setWishlistProducts(products)
        setWishlistIds(products.map((p) => p._id || p.id))
        return !currentlySaved
      }

      let added = false
      setWishlistIds((prev) => {
        if (prev.includes(productId)) {
          added = false
          return prev.filter((id) => id !== productId)
        }
        added = true
        return [...prev, productId]
      })
      return added
    },
    [useBackend, wishlistIds]
  )

  const removeFromWishlist = useCallback(
    async (productId) => {
      if (useBackend) {
        const res = await api.wishlist.remove(productId)
        const products = res.products || []
        setWishlistProducts(products)
        setWishlistIds(products.map((p) => p._id || p.id))
        return
      }
      setWishlistIds((prev) => prev.filter((id) => id !== productId))
    },
    [useBackend]
  )

  const moveToCart = useCallback(
    async (productId, payload = {}) => {
      if (!useBackend) return null
      const res = await api.wishlist.moveToCart(productId, payload)
      const products = res.wishlist?.products || []
      setWishlistProducts(products)
      setWishlistIds(products.map((p) => p._id || p.id))
      return res
    },
    [useBackend]
  )

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistProducts,
        loading,
        wishlistCount: wishlistIds.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        moveToCart,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

export const useWishlist = () => useContext(WishlistContext)
