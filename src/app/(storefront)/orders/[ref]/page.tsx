import { createClient } from '@/lib/supabase/server'
import { Order } from '@/types'
import { CheckCircle, Clock, XCircle, AlertCircle, Copy } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

const STATUS_CONFIG = {
  PENDING_PAYMENT: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', label: 'Awaiting Payment' },
  PAYMENT_SUBMITTED: { icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200', label: 'Payment Under Review' },
  VERIFIED: { icon: AlertCircle, color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-200', label: 'Payment Verified · Sourcing Card' },
  FULFILLED: { icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', label: 'Completed' },
  REJECTED: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50 border-red-200', label: 'Payment Not Verified' },
}

export default async function OrderStatusPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('orders')
    .select('*, products(*)')
    .eq('reference', ref.toUpperCase())
    .single()

  if (!data) notFound()
  const order = data as Order

  const cfg = STATUS_CONFIG[order.status]
  const Icon = cfg.icon

  const productLabel = order.products
    ? `${order.products.brand === 'APPLE' ? 'Apple' : 'Google Play'} Gift Card · $${order.products.denomination} USD`
    : order.custom_request ?? 'Custom gift card'

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold ${cfg.bg} ${cfg.color}`}>
          <Icon className="w-4 h-4" />
          {cfg.label}
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mt-4">Order #{order.reference}</h1>
      </div>

      {/* Gift card code — shown when fulfilled */}
      {order.status === 'FULFILLED' && order.gift_card_code && (
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-2xl p-6 mb-6 text-white text-center">
          <div className="text-sm font-medium text-indigo-200 mb-3">Your Gift Card Code</div>
          <div className="bg-white/10 rounded-xl p-4 font-mono text-2xl font-bold tracking-widest break-all mb-3">
            {order.gift_card_code}
          </div>
          {order.fulfillment_note && (
            <p className="text-indigo-200 text-sm">{order.fulfillment_note}</p>
          )}
          <p className="text-xs text-indigo-300 mt-3">Save this code — it cannot be re-issued</p>
        </div>
      )}

      {/* Order details */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden mb-4">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
          <span className="text-sm font-semibold text-slate-700">Order Details</span>
        </div>
        <div className="divide-y divide-slate-100">
          {[
            { label: 'Product', value: productLabel },
            { label: 'Amount Paid', value: `৳${order.total_price_bdt.toLocaleString()}` },
            { label: 'Payment Method', value: order.payment_method.replace('_', ' ') },
            { label: 'Ordered', value: new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
          ].map(({ label, value }) => (
            <div key={label} className="px-5 py-3.5 flex justify-between text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-medium text-slate-900 text-right max-w-xs">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Rejection reason */}
      {order.status === 'REJECTED' && order.rejection_reason && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 text-sm text-red-700">
          <span className="font-semibold">Reason: </span>{order.rejection_reason}
        </div>
      )}

      {/* Status messages */}
      {order.status === 'PENDING_PAYMENT' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-4">
          Please complete your payment and return to this page to submit proof.
          <Link href={`/checkout?product=${order.product_id}`} className="block mt-2 font-semibold underline">
            Go back to payment →
          </Link>
        </div>
      )}
      {order.status === 'PAYMENT_SUBMITTED' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 mb-4">
          We've received your payment proof and will verify it shortly (usually within a few hours). Bookmark this page to check back.
        </div>
      )}

      <div className="text-center mt-6">
        <Link href="/" className="text-sm text-slate-500 hover:text-indigo-600 transition-colors">← Back to shop</Link>
      </div>
    </div>
  )
}
