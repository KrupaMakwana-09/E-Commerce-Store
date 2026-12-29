/**
 * MERN API Abstraction Layer
 * -------------------------------------------------------------
 * When `VITE_API_BASE_URL` is configured (e.g. `http://localhost:5000/api`),
 * all auth, product, and order requests go directly to the live Express +
 * MongoDB + JWT backend with automatic Bearer token injection.
 *
 * When unset, falls back cleanly to browser Demo Mode so the UI stays usable
 * before the backend environment is configured.
 */

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
export const IS_DEMO_MODE = !API_BASE_URL
export const AUTH_TOKEN_KEY = 'sd_auth_token'

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token)
    else localStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // ignore storage quota errors
  }
}

function buildQueryString(params) {
  if (!params) return ''
  if (typeof params === 'string') {
    return params.startsWith('?') || params === '' ? params : `?${params}`
  }
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  }
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

async function request(path, options = {}) {
  if (IS_DEMO_MODE) {
    throw new Error('DEMO_MODE_ACTIVE')
  }
  const token = getAuthToken()
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new Error(
      'Unable to connect to the server. Make sure the backend is running at http://localhost:5000.'
    )
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => ({ message: 'Request failed' }))
  if (!response.ok) {
    const err = new Error(data.message || `HTTP ${response.status}`)
    err.status = response.status
    err.code = data.code || null
    throw err
  }
  return data
}

export const getProducts = (params = {}) => request(`/products${buildQueryString(params)}`)
export const getProductById = (id) => request(`/products/${id}`)
export const getProductBySlug = (slug) => request(`/products/slug/${encodeURIComponent(slug)}`)
export const createProduct = (payload) =>
  request('/products', { method: 'POST', body: JSON.stringify(payload) })
export const updateProduct = (id, payload) =>
  request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
export const deleteProduct = (id) => request(`/products/${id}`, { method: 'DELETE' })

export const api = {
  isDemoMode: IS_DEMO_MODE,
  products: {
    getAll: getProducts,
    getById: getProductById,
    getBySlug: getProductBySlug,
    create: createProduct,
    update: updateProduct,
    patch: (id, payload) => request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: deleteProduct,
  },
  auth: {
    signup: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    forgotPassword: (email) =>
      request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: (payload) =>
      request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
    me: () => request('/auth/me'),
    updateProfile: (payload) => request('/auth/me', { method: 'PUT', body: JSON.stringify(payload) }),
    changePassword: (payload) =>
      request('/auth/change-password', { method: 'PUT', body: JSON.stringify(payload) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    getUsers: () => request('/auth/users'),
  },
  orders: {
    getAll: (params = {}) => request(`/orders${buildQueryString(params)}`),
    getAdminAll: (params = {}) => request(`/orders/admin/all${buildQueryString(params)}`),
    getById: (id) => request(`/orders/${id}`),
    create: (payload) => request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
    cancel: (id, reason) =>
      request(`/orders/${id}/cancel`, { method: 'PATCH', body: JSON.stringify({ reason }) }),
    updateStatus: (id, status, note = '') =>
      request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }),
  },
  addresses: {
    getAll: () => request('/addresses'),
    create: (payload) => request('/addresses', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) =>
      request(`/addresses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/addresses/${id}`, { method: 'DELETE' }),
  },
  checkout: {
    get: (params = {}) => request(`/checkout${buildQueryString(params)}`),
    validate: (payload) =>
      request('/checkout/validate', { method: 'POST', body: JSON.stringify(payload) }),
    placeOrder: (payload, idempotencyKey) =>
      request('/checkout/place-order', {
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
        body: JSON.stringify({ ...payload, idempotencyKey }),
      }),
  },
  payments: {
    createOrder: (orderId) =>
      request('/payments/create-order', { method: 'POST', body: JSON.stringify({ orderId }) }),
    verify: (payload) =>
      request('/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),
    recordFailure: (payload) =>
      request('/payments/failure', { method: 'POST', body: JSON.stringify(payload) }),
    getByOrder: (orderId) => request(`/payments/${orderId}`),
    initiateRefund: (orderId, reason = '') =>
      request(`/payments/${orderId}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },
  uploads: {
    uploadProductImages: (files, productId = '') => {
      const formData = new FormData()
      for (const file of files) {
        formData.append('images', file)
      }
      if (productId) formData.append('productId', productId)
      return request('/uploads/products', { method: 'POST', body: formData })
    },
    deleteProductImage: (publicId, productId = '') =>
      request('/uploads/products', {
        method: 'DELETE',
        body: JSON.stringify({ publicId, ...(productId ? { productId } : {}) }),
      }),
  },
  adminAnalytics: {
    overview: (params = {}) => request(`/admin/analytics/overview${buildQueryString(params)}`),
    sales: (params = {}) => request(`/admin/analytics/sales${buildQueryString(params)}`),
    orders: (params = {}) => request(`/admin/analytics/orders${buildQueryString(params)}`),
    products: (params = {}) => request(`/admin/analytics/products${buildQueryString(params)}`),
    customers: (params = {}) => request(`/admin/analytics/customers${buildQueryString(params)}`),
    inventory: () => request('/admin/analytics/inventory'),
  },
  notifications: {
    getAll: (params = {}) => request(`/notifications${buildQueryString(params)}`),
    getUnreadCount: (params = {}) =>
      request(`/notifications/unread-count${buildQueryString(params)}`),
    markAsRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllAsRead: (params = {}) =>
      request(`/notifications/read-all${buildQueryString(params)}`, { method: 'PATCH' }),
    sendContact: (payload) =>
      request('/notifications/contact', { method: 'POST', body: JSON.stringify(payload) }),
    subscribeNewsletter: (email) =>
      request('/notifications/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    requestNewsletterManagement: (email) =>
      request('/notifications/newsletter/manage', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    unsubscribeNewsletter: (token) =>
      request('/notifications/newsletter/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
  },
  cart: {
    get: () => request('/cart'),
    add: (payload) => request('/cart', { method: 'POST', body: JSON.stringify(payload) }),
    updateItem: (itemId, quantity) =>
      request(`/cart/${itemId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
    removeItem: (itemId) => request(`/cart/${itemId}`, { method: 'DELETE' }),
    clear: () => request('/cart', { method: 'DELETE' }),
    sync: (items) => request('/cart/sync', { method: 'POST', body: JSON.stringify({ items }) }),
  },
  coupons: {
    getAll: () => request('/coupons'),
    create: (payload) => request('/coupons', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) =>
      request(`/coupons/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/coupons/${id}`, { method: 'DELETE' }),
    validate: (code, apply = false) =>
      request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, apply }) }),
  },
  wishlist: {
    get: () => request('/wishlist'),
    add: (productId) => request('/wishlist', { method: 'POST', body: JSON.stringify({ productId }) }),
    remove: (productId) => request(`/wishlist/${productId}`, { method: 'DELETE' }),
    moveToCart: (productId, payload = {}) =>
      request(`/wishlist/${productId}/move-to-cart`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  coupons: {
    validate: (code, apply = false) =>
      request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, apply }) }),
    getAll: () => request('/coupons'),
    create: (payload) => request('/coupons', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) =>
      request(`/coupons/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/coupons/${id}`, { method: 'DELETE' }),
  },
}
