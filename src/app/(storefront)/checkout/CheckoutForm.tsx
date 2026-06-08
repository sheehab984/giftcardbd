'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Product } from '@/types'
import { ArrowLeft, Upload, Loader2, CheckCircle } from 'lucide-react'
import Link from 'next/link'

const PAYMENT_METHODS = [
  { value: 'BKASH', label: 'bKash', number: '01XXXXXXXXXX' },
  { value: 'NAGAD', label: 'Nagad', number: '01XXXXXXXXXX' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer', number: 'Dutch-Bangla Bank · AC: XXXXXXXXXXXX' },
]

export default function CheckoutForm() {
  const router = useRouter()
  const params = useSearchParams()
  const productId = params.get('product')
  const isCustom = params.get('custom') === '1'

  const [product, setProduct] = useState<Product | null>(null)
  const [step, setStep] = useState<'details' | 'payment'>('details')
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState({
    name: '', email: '', phone: '',
    customRequest: '', customAmount: '',
    paymentMethod: 'BKASH',
    paymentRef: '',
  })
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (productId) {
      createClient()
        .from('products').select('*').eq('id', productId).single()
        .then(({ data }) => setProduct(data))
    }
  }, [productId])

  const priceLabel = product
    ? `৳${product.price_bdt.toLocaleString()}`
    : form.customAmount ? `৳${parseInt(form.customAmount).toLocaleString()}` : 'TBD'

  const selectedMethod = PAYMENT_METHODS.find(m => m.value === form.paymentMethod)!

  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError('')

    // Upload proof file client-side to Supabase Storage first
    let proofUrl: string | null = null
    if (proofFile) {
      const supabase = createClient()
      const ext = proofFile.name.split('.').pop()
      const path = `${Date.now()}.${ext}`
      const { data } = await supabase.storage.from('proofs').upload(path, proofFile)
      if (data) proofUrl = data.path
    }

    // Submit order through API route (handles rate limiting + email)
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: form.name,
        customer_email: form.email,
        customer_phone: form.phone || null,
        payment_method: form.paymentMethod,
        payment_reference: form.paymentRef || null,
        proof_file_url: proofUrl,
        product_id: product?.id ?? null,
        custom_request: !product ? form.customRequest : null,
        custom_amount: !product ? form.customAmount : null,
      }),
    })

    const json = await res.json()
    setSubmitting(false)

    if (!res.ok) {
      setSubmitError(json.error ?? 'Something went wrong. Please try again.')
      return
    }

    router.push(`/orders/${json.reference}`)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <Link href="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-indigo-600 text-sm mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to shop
      </Link>

      {/* Order summary card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6 flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${product?.brand === 'APPLE' ? 'bg-slate-900' : 'bg-slate-100'}`}>
          {isCustom ? '🎁' : product?.brand === 'APPLE' ? '🍎' : '🎮'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-900">
            {isCustom ? 'Custom Gift Card Request' : product ? `${product.brand === 'APPLE' ? 'Apple' : 'Google Play'} Gift Card · $${product.denomination}` : '…'}
          </div>
          <div className="text-sm text-slate-500">US Region · Digital delivery</div>
        </div>
        <div className="text-xl font-bold text-indigo-600 flex-shrink-0">{priceLabel}</div>
      </div>

      {step === 'details' && (
        <form onSubmit={e => { e.preventDefault(); setStep('payment') }} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-bold text-lg text-slate-900">Your details</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name *</label>
            <input required value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address *</label>
            <input type="email" required value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            <p className="text-xs text-slate-400 mt-1">Your order reference will be shown on screen</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone (optional)</label>
            <input type="tel" value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
          </div>

          {isCustom && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">What gift card do you need? *</label>
                <input required value={form.customRequest} onChange={e => setForm(f => ({...f, customRequest: e.target.value}))}
                  placeholder="e.g. Steam $50 USD, PlayStation $25 USD…"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Amount you will pay (BDT) *</label>
                <input type="number" required value={form.customAmount} onChange={e => setForm(f => ({...f, customAmount: e.target.value}))}
                  placeholder="e.g. 6000"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Payment Method *</label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map(m => (
                <button type="button" key={m.value}
                  onClick={() => setForm(f => ({...f, paymentMethod: m.value}))}
                  className={`py-3 rounded-xl border-2 text-sm font-semibold transition-all ${form.paymentMethod === m.value ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-colors">
            Continue to Payment →
          </button>
        </form>
      )}

      {step === 'payment' && (
        <form onSubmit={handlePaymentSubmit} className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-bold text-lg text-slate-900 mb-4">Send payment</h2>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-4">
              <div className="text-xs text-indigo-500 uppercase tracking-widest mb-1">{selectedMethod.label}</div>
              <div className="font-bold text-slate-900 text-lg">{selectedMethod.number}</div>
              <div className="text-sm text-slate-600 mt-2">Amount: <span className="font-bold text-indigo-600">{priceLabel}</span></div>
            </div>
            <p className="text-sm text-slate-500">Send the exact amount, then submit your transaction ID below.</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-lg text-slate-900">Submit proof</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Transaction ID *</label>
              <input required value={form.paymentRef} onChange={e => setForm(f => ({...f, paymentRef: e.target.value}))}
                placeholder="e.g. TXN1234567890"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Screenshot (optional)</label>
              <label className={`flex flex-col items-center gap-2 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors ${proofFile ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`}>
                {proofFile
                  ? <><CheckCircle className="w-6 h-6 text-indigo-600" /><span className="text-sm text-indigo-700 font-medium">{proofFile.name}</span></>
                  : <><Upload className="w-6 h-6 text-slate-400" /><span className="text-sm text-slate-500">Click to upload</span><span className="text-xs text-slate-400">JPEG, PNG or PDF · max 10MB</span></>
                }
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={e => setProofFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
            {submitError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                {submitError}
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setStep('details')}
                className="flex-1 border border-slate-200 hover:border-slate-300 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">
                ← Back
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</> : 'Submit Order →'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
