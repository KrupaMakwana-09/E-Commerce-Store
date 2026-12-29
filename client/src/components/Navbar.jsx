import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  LayoutDashboard,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import AnnouncementBar from './AnnouncementBar'
import NotificationBell from './NotificationBell'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Women', to: '/women' },
  { label: 'Kids', to: '/kids' },
  { label: 'New Arrivals', to: '/new-arrivals' },
  { label: 'Offers', to: '/offers' },
]

export default function Navbar({ onOpenSearch }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const { itemCount, openDrawer } = useCart()
  const { wishlistCount } = useWishlist()
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setAccountMenuOpen(false)
  }, [location.pathname])

  const isHomeTop = location.pathname === '/' && !scrolled

  return (
    <header className="sticky top-0 z-50 w-full">
      <AnnouncementBar />
      <nav
        className={`w-full transition-all duration-500 border-b ${
          scrolled
            ? 'bg-[#FAF8F5]/95 backdrop-blur-md border-[#E4DDD2] shadow-[0_6px_30px_-20px_rgba(18,18,17,0.2)]'
            : isHomeTop
            ? 'bg-[#FAF8F5]/95 backdrop-blur-sm border-[#E4DDD2]/80'
            : 'bg-[#FAF8F5] border-[#E4DDD2]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-18 sm:h-20 flex items-center justify-between gap-4">
          {/* Left: Mobile toggle + Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <BrandLogo />
          </div>

          {/* Center: Editorial Navigation Links */}
          <div className="hidden lg:flex items-center gap-9">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `nav-link-luxury text-[11px] uppercase tracking-[0.22em] font-medium transition-colors ${
                    isActive
                      ? 'active text-[#121211]'
                      : 'text-[#32302C] hover:text-[#9A7C45]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          {/* Right: Utility Icons */}
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={onOpenSearch}
              className="p-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer flex items-center gap-2"
              aria-label="Search products"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
              <span className="hidden xl:inline text-[11px] uppercase tracking-[0.18em]">Search</span>
            </button>

            <Link
              to="/wishlist"
              className="relative p-2 text-[#121211] hover:text-[#9A7C45] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#BFA065] text-[#FAF8F5] text-[9px] font-semibold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Account dropdown & Notifications */}
            {isAuthenticated && <NotificationBell scope="user" />}
            <div className="relative">
              {isAuthenticated ? (
                <button
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="p-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer flex items-center gap-1.5"
                  aria-label="Account menu"
                >
                  <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  <span className="hidden md:inline text-[11px] uppercase tracking-[0.14em] max-w-[90px] truncate">
                    {user?.fullName?.split(' ')[0]}
                  </span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="p-2 text-[#121211] hover:text-[#9A7C45] transition-colors flex items-center gap-1.5"
                  aria-label="Sign in"
                >
                  <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
                </Link>
              )}

              {accountMenuOpen && isAuthenticated && (
                <div className="absolute right-0 mt-2 w-56 bg-[#FAF8F5] border border-[#E4DDD2] shadow-xl py-2 z-50 animate-fade-in">
                  <div className="px-4 py-2.5 border-b border-[#E4DDD2]">
                    <p className="text-xs font-medium text-[#121211] truncate">{user.fullName}</p>
                    <p className="text-[11px] text-[#756F66] truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    className="flex items-center justify-between px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#32302C] hover:bg-[#F3EFE9] transition-colors"
                  >
                    My Account
                  </Link>
                  <Link
                    to="/orders"
                    className="flex items-center justify-between px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#32302C] hover:bg-[#F3EFE9] transition-colors"
                  >
                    My Orders
                  </Link>
                  <Link
                    to="/wishlist"
                    className="flex items-center justify-between px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#32302C] hover:bg-[#F3EFE9] transition-colors"
                  >
                    Saved Pieces <span className="text-[#9A7C45]">{wishlistCount}</span>
                  </Link>
                  <Link
                    to="/cart"
                    className="flex items-center justify-between px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#32302C] hover:bg-[#F3EFE9] transition-colors"
                  >
                    Shopping Bag <span className="text-[#9A7C45]">{itemCount}</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#9A7C45] font-medium hover:bg-[#F4EDE0] transition-colors"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      logout()
                      setAccountMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#121211] hover:bg-[#F3EFE9] border-t border-[#E4DDD2] mt-1 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] px-2.5 py-1.5 border border-[#E4DDD2] text-[#32302C] hover:border-[#BFA065] hover:text-[#9A7C45] transition-colors"
                title="Admin Dashboard"
              >
                <LayoutDashboard className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="hidden xl:inline">Admin</span>
              </Link>
            )}

            <button
              onClick={openDrawer}
              className="relative p-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer flex items-center gap-1.5"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#121211] text-[#FAF8F5] text-[10px] font-medium flex items-center justify-center">
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div
            className="absolute inset-0 bg-[#121211]/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[84%] max-w-sm h-full bg-[#FAF8F5] flex flex-col justify-between p-6 shadow-2xl animate-fade-in">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E4DDD2]">
                <BrandLogo size="sm" />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-2 text-[#121211] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>
              <ul className="mt-6 space-y-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `flex items-center justify-between py-3.5 border-b border-[#E4DDD2]/60 text-sm uppercase tracking-[0.2em] ${
                          isActive ? 'text-[#9A7C45] font-medium' : 'text-[#121211]'
                        }`
                      }
                    >
                      {item.label}
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </NavLink>
                  </li>
                ))}
                <li>
                  <Link
                    to="/women?category=western"
                    className="flex items-center justify-between py-3.5 border-b border-[#E4DDD2]/60 text-xs uppercase tracking-[0.18em] text-[#756F66]"
                  >
                    Women · Western Edit <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/women?category=ethnic"
                    className="flex items-center justify-between py-3.5 border-b border-[#E4DDD2]/60 text-xs uppercase tracking-[0.18em] text-[#756F66]"
                  >
                    Women · Ethnic Couture <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 pt-6 border-t border-[#E4DDD2]">
              <Link
                to={isAuthenticated ? '/wishlist' : '/login'}
                className="block w-full py-3 text-center bg-[#121211] text-[#FAF8F5] text-xs uppercase tracking-[0.22em]"
              >
                {isAuthenticated ? 'View Saved Pieces' : 'Sign In / Create Account'}
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="block w-full py-3 text-center border border-[#121211] text-[#121211] text-xs uppercase tracking-[0.22em]"
                >
                  Admin Dashboard
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  )
}
