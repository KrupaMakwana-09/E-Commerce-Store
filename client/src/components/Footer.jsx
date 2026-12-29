import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Instagram, Mail, MapPin, Phone } from 'lucide-react'
import BrandLogo from './BrandLogo'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { api, IS_DEMO_MODE } from '../services/api'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { showToast } = useToast()
  const { isAdmin } = useAuth()

  const handleSubscribe = async (e) => {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'error')
      return
    }

    if (IS_DEMO_MODE) {
      showToast('Connect the Express backend to join the private list.', 'error')
      return
    }

    setSubmitting(true)
    try {
      const response = await api.notifications.subscribeNewsletter(email.trim())
      showToast(response.message, 'success')
      setEmail('')
    } catch (err) {
      showToast(err.message || 'Unable to subscribe right now. Please try again.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <footer className="bg-[#121211] text-[#FAF8F5] border-t border-[#BFA065]/20">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-20 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-[#FAF8F5]/12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-6">
            <BrandLogo variant="light" size="lg" />
            <p className="text-sm text-[#FAF8F5]/65 leading-relaxed max-w-sm">
              Timeless luxury dressing across contemporary Western silhouettes, hand-finished
              Indian Ethnic couture, and heirloom Kids wear for ages 1–12.
            </p>
            <div className="space-y-2.5 text-xs text-[#FAF8F5]/70">
              <p className="flex items-center gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-[#BFA065]" />
                Select Dresses Flagship Atelier, India
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-[#BFA065]" />
                +91 98000 12345 (Concierge Mon–Sat)
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-[#BFA065]" />
                concierge@selectdresses.com
              </p>
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] uppercase tracking-[0.26em] text-[#D8C39E] font-medium mb-5">
              Collections
            </h4>
            <ul className="space-y-3 text-sm text-[#FAF8F5]/70">
              <li><Link to="/women?category=western" className="hover:text-[#D8C39E] transition-colors">Women · Western</Link></li>
              <li><Link to="/women?category=ethnic" className="hover:text-[#D8C39E] transition-colors">Women · Ethnic</Link></li>
              <li><Link to="/kids" className="hover:text-[#D8C39E] transition-colors">Kids · Ages 1–12</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-[#D8C39E] transition-colors">New Arrivals</Link></li>
              <li><Link to="/offers" className="hover:text-[#D8C39E] transition-colors">Seasonal Offers</Link></li>
              <li><Link to="/about" className="hover:text-[#D8C39E] transition-colors">About Select Dresses</Link></li>
            </ul>
          </div>

          {/* Client Care */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] uppercase tracking-[0.26em] text-[#D8C39E] font-medium mb-5">
              Client Care
            </h4>
            <ul className="space-y-3 text-sm text-[#FAF8F5]/70">
              <li><Link to="/cart" className="hover:text-[#D8C39E] transition-colors">Shopping Bag</Link></li>
              <li><Link to="/wishlist" className="hover:text-[#D8C39E] transition-colors">Wishlist</Link></li>
              <li><Link to="/login" className="hover:text-[#D8C39E] transition-colors">Sign In</Link></li>
              <li><Link to="/signup" className="hover:text-[#D8C39E] transition-colors">Create Account</Link></li>
              <li><Link to="/contact" className="hover:text-[#D8C39E] transition-colors">Contact Us</Link></li>
              {isAdmin && <li><Link to="/admin" className="hover:text-[#D8C39E] transition-colors">Admin Portal</Link></li>}
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-5">
            <h4 className="text-[11px] uppercase tracking-[0.26em] text-[#D8C39E] font-medium">
              The Private List
            </h4>
            <p className="text-sm text-[#FAF8F5]/65 leading-relaxed">
              Receive early invitations to limited capsule releases, festive lookbooks, and
              private atelier privileges.
            </p>
            <form onSubmit={handleSubscribe} className="flex border-b border-[#FAF8F5]/35 pb-2 focus-within:border-[#BFA065] transition-colors">
              <input
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="bg-transparent text-sm text-[#FAF8F5] placeholder:text-[#FAF8F5]/40 outline-none flex-1 pr-3"
              />
              <button
                type="submit"
                disabled={submitting}
                className="text-[11px] uppercase tracking-[0.2em] text-[#D8C39E] hover:text-[#FAF8F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Joining' : 'Join'} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
            <Link to="/private-list" className="inline-block text-xs text-[#FAF8F5]/60 underline decoration-[#BFA065]/50 underline-offset-4 transition-colors hover:text-[#D8C39E]">
              Manage Private List subscription
            </Link>
            <div className="flex items-center gap-4 pt-2 text-[#FAF8F5]/60">
              <a href="#top" aria-label="Instagram" className="hover:text-[#D8C39E] transition-colors">
                <Instagram className="w-4 h-4" strokeWidth={1.5} />
              </a>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#FAF8F5]/45">
                @selectdresses.atelier
              </span>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] tracking-[0.12em] text-[#FAF8F5]/50">
          <p>© {new Date().getFullYear()} Select Dresses. All rights reserved.</p>
          <p className="text-center sm:text-right">
            Select Dresses Atelier · Western, Ethnic &amp; Kids Collections
          </p>
        </div>
      </div>
    </footer>
  )
}
