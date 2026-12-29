import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { MEDIA } from '../config/media'

export default function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup'
  const { login, signup, forgotPassword, resetPassword } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const resetToken = searchParams.get('resetToken') || ''

  const [showPassword, setShowPassword] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [resetConfirmPassword, setResetConfirmPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    setForm({
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    })
    setError('')
    setShowPassword(false)
  }, [mode])

  const update = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')

    if (resetToken) {
      if (resetPasswordValue.length < 6) {
        setError('Password must be at least 6 characters.')
        return
      }
      if (resetPasswordValue !== resetConfirmPassword) {
        setError('Passwords do not match.')
        return
      }
      setSubmitting(true)
      const res = await resetPassword({
        token: resetToken,
        newPassword: resetPasswordValue,
      })
      setSubmitting(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      showToast(res.message)
      setSearchParams({}, { replace: true })
      navigate('/login')
      return
    }

    if (forgotMode) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError('Please enter a valid email address.')
        return
      }
      setSubmitting(true)
      const res = await forgotPassword(form.email)
      setSubmitting(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      setNotice(res.message)
      return
    }

    if (isSignup) {
      if (form.fullName.trim().length < 2) {
        setError('Full name must be at least 2 characters.')
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError('Please enter a valid email address.')
        return
      }
      if (form.phone.replace(/\D/g, '').length < 7 || form.phone.replace(/\D/g, '').length > 15) {
        setError('Please enter a valid phone number.')
        return
      }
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
              {resetToken ? 'Reset Password' : forgotMode ? 'Forgot Password' : isSignup ? 'Sign Up' : 'Sign In'}
            </h1>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="p-3.5 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            {resetToken ? (
              <>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">New Password</label>
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Confirm New Password</label>
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                  />
                </div>
                <button type="submit" disabled={submitting} className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] cursor-pointer mt-2 disabled:opacity-60">
                  {submitting ? 'Resetting Password...' : 'Reset Password'}
                </button>
              </>
            ) : forgotMode ? (
              <>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Email Address</label>
                  <input
                    required
                    name="forgotEmail"
                    type="email"
                    value={form.email}
                    onChange={update('email')}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                  />
                </div>
                <button type="submit" disabled={submitting} className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] cursor-pointer mt-2 disabled:opacity-60">
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </button>
                <button type="button" onClick={() => { setForgotMode(false); setError(''); setNotice('') }} className="w-full text-xs text-[#756F66] underline underline-offset-4">
                  Back to Sign In
                </button>
              </>
            ) : (
              <>
                {isSignup && (
                  <>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Full Name</label>
                      <input required name="signupFullName" autoComplete="off" value={form.fullName} onChange={update('fullName')} placeholder="Priya Nair" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Phone Number</label>
                      <input required name="signupPhone" type="tel" autoComplete="off" value={form.phone} onChange={update('phone')} placeholder="+91 98201 44512" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Email Address</label>
                  <input required name={isSignup ? 'signupEmail' : 'loginAccount'} type="email" autoComplete="off" data-lpignore="true" data-1p-ignore="true" value={form.email} onChange={update('email')} placeholder="you@example.com" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Password</label>
                  <div className="relative">
                    <input required name={isSignup ? 'signupPassword' : 'loginSecret'} type={showPassword ? 'text' : 'password'} autoComplete="new-password" data-lpignore="true" data-1p-ignore="true" value={form.password} onChange={update('password')} placeholder="••••••••" className="w-full px-4 py-3 pr-11 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756F66] hover:text-[#121211] cursor-pointer" aria-label="Toggle password visibility">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {isSignup && (
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Confirm Password</label>
                    <input required name="signupConfirmPassword" type="password" autoComplete="new-password" data-lpignore="true" data-1p-ignore="true" value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="••••••••" className="w-full px-4 py-3 text-sm bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none" />
                  </div>
                )}
                {!isSignup && (
                  <button type="button" onClick={() => { setForgotMode(true); setError(''); setNotice('') }} className="w-full text-right text-xs text-[#756F66] underline underline-offset-4">
                    Forgot password?
                  </button>
                )}
                <button type="submit" disabled={submitting} className="btn-luxury w-full py-4 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] cursor-pointer mt-2 disabled:opacity-60 disabled:cursor-not-allowed">
                  {submitting
                    ? isSignup ? 'Creating Account...' : 'Signing In...'
                    : isSignup ? 'Create Account' : 'Sign In'}
                </button>
              </>
            )}
          </form>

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
