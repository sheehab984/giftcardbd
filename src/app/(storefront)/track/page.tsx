'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Search, Loader2 } from 'lucide-react'

export default function TrackPage() {
  const router = useRouter()
  const [ref, setRef] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data } = await createClient()
      .from('orders')
      .select('reference')
      .eq('reference', ref.trim().toUpperCase())
      .eq('customer_email', email.trim().toLowerCase())
      .single()
    setLoading(false)
    if (data) router.push(`/orders/${data.reference}`)
    else setError('No order found. Please check your reference number and email.')
  }

  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <div className="text-center mb-10">
        <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Search className="w-7 h-7 text-indigo-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Track Your Order</h1>
        <p className="text-slate-500 text-sm mt-2">Enter your order reference and email to check the status</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Order Reference</label>
          <input required value={ref} onChange={e => setRef(e.target.value.toUpperCase())}
            placeholder="e.g. A1B2C3D4E5"
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent uppercase" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
            placeholder="The email you used when ordering"
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Searching…</> : 'Find My Order →'}
        </button>
      </form>
    </div>
  )
}
