import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api, IS_DEMO_MODE } from '../services/api'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function PrivateListPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const token = searchParams.get('token') || ''
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const requestLink = async (event) => {
    event.preventDefault()
    setStatus(null)
    const normalizedEmail = email.trim()
    if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      setStatus({ type: 'error', message: 'Enter a valid email address.' })
      return
    }
    if (IS_DEMO_MODE) {
      setStatus({ type: 'error', message: 'Connect the Express backend to manage your subscription.' })
      return
    }

    setSubmitting(true)
    try {
      const response = await api.notifications.requestNewsletterManagement(normalizedEmail)
      setStatus({ type: 'success', message: response.message })
      setEmail('')
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Unable to send a management link right now.' })
    } finally {
      setSubmitting(false)
    }
  }

  const unsubscribe = async () => {
    setStatus(null)
    if (!/^[a-f\d]{64}$/i.test(token)) {
      setStatus({ type: 'error', message: 'This management link is invalid. Request a new link below.' })
      return
    }
    if (IS_DEMO_MODE) {
      setStatus({ type: 'error', message: 'Connect the Express backend to manage your subscription.' })
      return
    }

    setSubmitting(true)
    try {
      const response = await api.notifications.unsubscribeNewsletter(token)
      navigate('/private-list', { replace: true, state: { message: response.message } })
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Unable to update your subscription.' })
    } finally {
      setSubmitting(false)
    }
  }

  const successMessage = status?.type === 'success' ? status.message : null
  const navigationMessage = location.state?.message

  return (
    <div className="flex-1 bg-[#FAF8F5]">
      <section className="bg-[#121211] px-6 py-16 text-center text-[#FAF8F5] md:py-20">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[#D8C39E]">Select Dresses</p>
        <h1 className="font-serif text-4xl font-light md:text-5xl">Private List Preferences</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#FAF8F5]/65">
          Keep your subscription the way you like it. Secure links are sent only to the subscribed email address.
        </p>
      </section>

      <section className="mx-auto max-w-xl px-6 py-14 md:py-20">
        <div className="border border-[#E4DDD2] bg-white p-6 shadow-sm md:p-9">
          {(successMessage || navigationMessage || status) && (
            <p
              role="status"
              className={`mb-6 border px-4 py-3 text-sm ${
                status?.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {status?.message || successMessage || navigationMessage}
            </p>
          )}

          {token ? (
            <>
              <h2 className="font-serif text-2xl font-light">Confirm unsubscribe</h2>
              <p className="mt-3 text-sm leading-6 text-[#756F66]">
                Confirm below to stop receiving Private List invitations and updates.
              </p>
              <button
                type="button"
                onClick={unsubscribe}
                disabled={submitting}
                className="mt-7 w-full bg-[#121211] px-6 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors hover:bg-[#9A7C45] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Updating subscription…' : 'Unsubscribe'}
              </button>
              {status?.type === 'error' && (
                <button
                  type="button"
                  onClick={() => navigate('/private-list', { replace: true })}
                  className="mt-4 w-full text-center text-xs text-[#756F66] underline underline-offset-4 hover:text-[#9A7C45]"
                >
                  Request a new management link
                </button>
              )}
            </>
          ) : (
            <>
              <h2 className="font-serif text-2xl font-light">Request a secure management link</h2>
              <p className="mt-3 text-sm leading-6 text-[#756F66]">
                Enter the subscribed email address. If it is on the Private List, we will email a secure link to update your preference.
              </p>
              <form onSubmit={requestLink} className="mt-7 space-y-4">
                <div>
                  <label htmlFor="management-email" className="mb-2 block text-xs font-medium text-[#5B554C]">Email address</label>
                  <input
                    id="management-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      setStatus(null)
                    }}
                    className="w-full border border-[#CFC6B7] bg-transparent px-4 py-3 text-sm outline-none transition-colors focus:border-[#9A7C45]"
                  />
                </div>
                <button type="submit" disabled={submitting} className="w-full bg-[#121211] px-6 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors hover:bg-[#9A7C45] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? 'Sending link…' : 'Email management link'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
