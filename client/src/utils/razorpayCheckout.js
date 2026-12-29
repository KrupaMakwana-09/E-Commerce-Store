let scriptPromise = null

export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true)
  }
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
  return scriptPromise
}

/**
 * Opens Razorpay Checkout and resolves/rejects based on user action.
 */
export async function openRazorpayCheckout({
  keyId,
  razorpayOrderId,
  amountPaise,
  currency = 'INR',
  orderNumber,
  customer = {},
}) {
  const loaded = await loadRazorpayScript()
  if (!loaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay Checkout. Please check your internet connection.')
  }

  const key = keyId || import.meta.env.VITE_RAZORPAY_KEY_ID
  if (!key) {
    throw new Error('Razorpay Key ID is not configured.')
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key,
      amount: amountPaise,
      currency,
      name: 'Select Dresses',
      description: `Order ${orderNumber}`,
      order_id: razorpayOrderId,
      prefill: {
        name: customer.fullName || '',
        email: customer.email || '',
        contact: customer.phone || '',
      },
      theme: {
        color: '#121211',
      },
      handler: (response) => {
        resolve(response)
      },
      modal: {
        ondismiss: () => {
          reject(new Error('Checkout dismissed before payment completion.'))
        },
      },
    })

    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'Payment failed at Razorpay.'))
    })

    rzp.open()
  })
}
