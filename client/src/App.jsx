import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import { StoreProvider } from './context/StoreContext'
import { ToastProvider } from './context/ToastContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import SearchOverlay from './components/SearchOverlay'
import CartDrawer from './components/CartDrawer'
import ScrollToTop from './components/ScrollToTop'
import ErrorBoundary from './components/ErrorBoundary'
import { useAuth } from './context/AuthContext'

const HomePage = lazy(() => import('./pages/HomePage'))
const CollectionPage = lazy(() => import('./pages/CollectionPage'))
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'))
const WishlistPage = lazy(() => import('./pages/WishlistPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const MyOrdersPage = lazy(() => import('./pages/MyOrdersPage'))
const OrderDetailsPage = lazy(() => import('./pages/OrderDetailsPage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const PrivateListPage = lazy(() => import('./pages/PrivateListPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function RequireAdmin({ children }) {
  const { isAdmin, loading } = useAuth()

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center text-xs uppercase tracking-[0.2em] text-[#756F66]">
        Verifying administrator access…
      </div>
    )
  }

  return isAdmin ? children : <Navigate to="/" replace />
}

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false)
  const location = useLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#121211]">
      <ScrollToTop />
      {!isAdminRoute && <Navbar onOpenSearch={() => setSearchOpen(true)} />}

      <main className="flex-1">
        <Suspense
          fallback={
            <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center text-xs uppercase tracking-[0.2em] text-[#756F66]">
              Loading Select Dresses…
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/women" element={<CollectionPage mode="women" />} />
            <Route path="/kids" element={<CollectionPage mode="kids" />} />
            <Route path="/new-arrivals" element={<CollectionPage mode="new" />} />
            <Route path="/offers" element={<CollectionPage mode="offers" />} />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/orders" element={<MyOrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/private-list" element={<PrivateListPage />} />
            <Route path="/admin" element={<RequireAdmin><AdminDashboardPage /></RequireAdmin>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      {!isAdminRoute && <Footer />}
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartDrawer />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <WishlistProvider>
              <CartProvider>
                <ErrorBoundary>
                  <AppShell />
                </ErrorBoundary>
              </CartProvider>
            </WishlistProvider>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
