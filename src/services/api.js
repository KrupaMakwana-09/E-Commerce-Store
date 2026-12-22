/**
 * MERN-Ready API Abstraction Layer
 * -------------------------------------------------------------
 * Currently operates in DEMO MODE using browser `localStorage`
 * so the storefront and admin dashboard work out of the box
 * without pretending a live backend, database, or payment gateway exists.
 *
 * When your Node.js + Express + MongoDB server is running:
 *   1. Add `VITE_API_BASE_URL=http://localhost:5000/api` to `.env`
 *   2. Requests automatically route through the real REST endpoints
 *      scaffolded in `server/routes/`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
export const IS_DEMO_MODE = !API_BASE_URL

async function request(path, options = {}) {
  if (IS_DEMO_MODE) {
    throw new Error('DEMO_MODE_ACTIVE')
  }
  const token = localStorage.getItem('sd_auth_token')
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(err.message || `HTTP ${response.status}`)
  }
  return response.json()
}

export const api = {
  isDemoMode: IS_DEMO_MODE,
  products: {
    getAll: (params = '') => request(`/products${params}`),
    getById: (id) => request(`/products/${id}`),
    create: (payload) => request('/products', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  },
  auth: {
    login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    signup: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    me: () => request('/auth/me'),
  },
  orders: {
    getAll: () => request('/orders'),
    create: (payload) => request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
    updateStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  },
}
