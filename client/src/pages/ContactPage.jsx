import { useState } from 'react'
import { Mail, MapPin, Phone } from 'lucide-react'
import { api, IS_DEMO_MODE } from '../services/api'

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' }

function validateForm(form) {
  const errors = {}
  const name = form.name.trim()
  const email = form.email.trim()
  const subject = form.subject.trim()
  const message = form.message.trim()

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Enter your name (2–120 characters).'
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }
  if (subject.length > 150) {
    errors.subject = 'Subject must be 150 characters or fewer.'
  }
  if (message.length < 10 || message.length > 5000) {
    errors.message = 'Message must be between 10 and 5,000 characters.'
  }
  return errors
}

const inputClass =
  'w-full border border-[#CFC6B7] bg-transparent px-4 py-3 text-sm outline-none transition-colors focus:border-[#9A7C45]'

export default function ContactPage() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setStatus(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validateForm(form)
    setErrors(nextErrors)
    setStatus(null)
    if (Object.keys(nextErrors).length > 0) return

    if (IS_DEMO_MODE) {
      setStatus({
        type: 'error',
        message: 'Connect the Express backend to send your inquiry.',
      })
      return
    }

    setSubmitting(true)
    try {
      const response = await api.notifications.sendContact({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      })
      setStatus({ type: 'success', message: response.message })
      setForm(EMPTY_FORM)
      setErrors({})
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'We could not send your inquiry. Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 bg-[#FAF8F5]">
      <section className="bg-[#121211] px-6 py-16 text-center text-[#FAF8F5] md:py-20">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[#D8C39E]">Select Dresses Client Care</p>
        <h1 className="font-serif text-4xl font-light md:text-5xl">Contact Us</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#FAF8F5]/65">
          Our Client Care team is here to help with orders, styling, and anything else you need.
        </p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-14 md:grid-cols-[0.8fr_1.2fr] md:px-10 md:py-20">
        <aside className="space-y-8">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#9A7C45]">We are at your service</p>
            <h2 className="mt-3 font-serif text-3xl font-light">A personal response, always.</h2>
            <p className="mt-4 text-sm leading-7 text-[#756F66]">
              Send us a note and our team will be in touch as soon as possible.
            </p>
          </div>
          <div className="space-y-5 text-sm text-[#5B554C]">
            <p className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 text-[#9A7C45]" /> concierge@selectdresses.com</p>
            <p className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 text-[#9A7C45]" /> +91 98000 12345 · Mon–Sat</p>
            <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 text-[#9A7C45]" /> Select Dresses Flagship Atelier, India</p>
          </div>
        </aside>

        <form onSubmit={handleSubmit} noValidate className="space-y-5 border border-[#E4DDD2] bg-white p-6 shadow-sm md:p-9">
          {status && (
            <p
              role="status"
              className={`border px-4 py-3 text-sm ${
                status.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {status.message}
            </p>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-2 block text-xs font-medium text-[#5B554C]">Full name</label>
              <input id="contact-name" autoComplete="name" value={form.name} onChange={update('name')} maxLength={120} className={inputClass} aria-invalid={Boolean(errors.name)} />
              {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-2 block text-xs font-medium text-[#5B554C]">Email address</label>
              <input id="contact-email" type="email" autoComplete="email" value={form.email} onChange={update('email')} maxLength={254} className={inputClass} aria-invalid={Boolean(errors.email)} />
              {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="mb-2 block text-xs font-medium text-[#5B554C]">Subject <span className="text-[#756F66]">(optional)</span></label>
            <input id="contact-subject" value={form.subject} onChange={update('subject')} maxLength={150} className={inputClass} aria-invalid={Boolean(errors.subject)} />
            {errors.subject && <p className="mt-1 text-xs text-red-700">{errors.subject}</p>}
          </div>

          <div>
            <label htmlFor="contact-message" className="mb-2 block text-xs font-medium text-[#5B554C]">How can we help?</label>
            <textarea id="contact-message" rows={6} value={form.message} onChange={update('message')} maxLength={5000} className={`${inputClass} resize-y`} aria-invalid={Boolean(errors.message)} />
            <div className="mt-1 flex justify-between text-xs text-[#756F66]">
              {errors.message ? <span className="text-red-700">{errors.message}</span> : <span>10–5,000 characters</span>}
              <span>{form.message.length}/5000</span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="w-full bg-[#121211] px-6 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors hover:bg-[#9A7C45] disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? 'Sending your message…' : 'Send inquiry'}
          </button>
        </form>
      </section>
    </div>
  )
}
