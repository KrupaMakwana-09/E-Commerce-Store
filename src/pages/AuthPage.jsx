import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, Eye, EyeOff, Info, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { MEDIA } from '../config/media'

export default function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup'
  const { login, signup, loginAsDemoAdmin, isDemoMode } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')

  const update = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (isSignup) {
      if (form.password.length < 6) {
        setError('Password must be at least 6 characters.')
        return
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      setSubmitting(true)
      const res = await signup(form)
      setSubmitting(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      showToast(`Welcome to Select Dresses, ${res.user.fullName}!`)
      navigate('/')
    } else {
      setSubmitting(true)
      const res = await login(form)
      setSubmitting(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      showToast(`Welcome back, ${res.user.fullName}!`)
      navigate(res.user.role === 'admin' ? '/admin' : '/')
    }
  }

  const handleAdminDemo = () => {
    const admin = loginAsDemoAdmin()
    if (!admin) return
    showToast('Signed in to Admin Dashboard (Demo Mode).', 'info')
    navigate('/admin')
  }

  return (
    <div className="min-h-[82vh] grid grid-cols-1 lg:grid-cols-2 bg-[#FAF8F5]">
      {/* Editorial Image Panel */}
      <div className="hidden lg:block relative overflow-hidden bg-[#121211]">
        <img
          src={isSignup ? MEDIA.hero.ethnicCampaign : MEDIA.hero.westernCampaign}
          alt="Select Dresses Editorial"
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121211]/80 via-[#121211]/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-[#FAF8F5]">
          <p className="text-[10px] uppercase tracking-[0.34em] text-[#D8C39E]">
            Select Dresses Private Client
          </p>
          <h2 className="font-serif text-5xl font-light mt-3 leading-tight">
            {isSignup ? 'Join the Atelier Circle' : 'Welcome Back to Timeless Style'}
          </h2>
          <p className="text-sm text-[#FAF8F5]/75 mt-3 max-w-md leading-relaxed">
            Save curated silhouettes, enjoy streamlined checkout, and access seasonal atelier
            privileges across Women's and Kids collections.
          </p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex items-center justify-center px-6 py-16 lg:px-16">
        <div className="w-full max-w-md space-y-8">
          <div>
            <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45]">
              {isSignup ? 'Create Account' : 'Client Sign In'}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
              {isSignup ? 'Sign Up' : 'Sign In'}
            </h1>
          </div>

          {isDemoMode ? (
            <div className="p-3.5 bg-[#F4EDE0] border border-[#BFA065]/40 flex gap-2.5 text-[11px] text-[#4F4A43]">
              <Info className="w-4 h-4 text-[#9A7C45] shrink-0 mt-0.5" />
              <p>
                <strong>Demo Auth Mode:</strong> Set <code className="text-[#121211]">VITE_API_BASE_URL</code> in{' '}
                <code className="text-[#121211]">.env</code> to connect to the live Express + JWT + MongoDB API.
              </p>
            </div>
          ) : (
            <div className="p-3.5 bg-[#F4EDE0] border border-[#BFA065]/40 flex gap-2.5 text-[11px] text-[#4F4A43]">
              <Lock className="w-4 h-4 text-[#9A7C45] shrink-0 mt-0.5" />
              <p>
                <strong>Secured with JWT:</strong> Passwords are hashed with bcrypt and sessions
                are protected via signed tokens on the server.
              </p>
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Full Name</label>
                  <input required value={form.fullName} onChange={update('fullName')} placeholder="Priya Nair" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Phone Number</label>
                  <input required type="tel" value={form.phone} onChange={update('phone')} placeholder="+91 98201 44512" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
              </>
            )}

            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Email Address</label>
              <input required type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Password</label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-11 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756F66] hover:text-[#121211] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSignup && (
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Confirm Password</label>
                <input
                  required
                  type="password"
                  value={form.confirmPassword}
                  onChange={update('confirmPassword')}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] cursor-pointer mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting
                ? isSignup
                  ? 'Creating Account...'
                  : 'Signing In...'
                : isSignup
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          {!isSignup && isDemoMode && (
            <button
              onClick={handleAdminDemo}
              className="w-full py-3.5 border border-[#BFA065] text-[#9A7C45] hover:bg-[#F4EDE0] text-[10px] uppercase tracking-[0.22em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" /> Preview Admin Dashboard (Demo)
            </button>
          )}

          <p className="text-xs text-center text-[#756F66]">
            {isSignup ? (
              <>
                Already have an account?{' '}
                <Link to="/login" className="text-[#121211] underline underline-offset-4">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to Select Dresses?{' '}
                <Link to="/signup" className="text-[#121211] underline underline-offset-4">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
