import { createServiceClient } from '@/lib/supabase/server'
import { Order } from '@/types'
import { notFound } from 'next/navigation'
import OrderActions from './OrderActions'

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createServiceClient()
  const { data } = await supabase
    .from('orders')
    .select('*, products(*)')
    .eq('id', id)
    .single()

  if (!data) notFound()
  const order = data as Order

  const productLabel = order.products
    ? `${order.products.brand === 'APPLE' ? 'Apple' : 'Google Play'} Gift Card · $${order.products.denomination} USD`
    : order.custom_request ?? 'Custom gift card'

  // Generate signed URL for proof file if exists
  let proofUrl: string | null = null
  if (order.proof_file_url) {
    const { data: signed } = await supabase.storage.from('proofs')
      .createSignedUrl(order.proof_file_url, 3600)
    proofUrl = signed?.signedUrl ?? null
  }

  let fulfillmentScreenshotUrl: string | null = null
  if (order.fulfillment_screenshot_url) {
    const { data: signed } = await supabase.storage.from('fulfillment')
      .createSignedUrl(order.fulfillment_screenshot_url, 3600)
    fulfillmentScreenshotUrl = signed?.signedUrl ?? null
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/admin" className="text-slate-400 hover:text-slate-700 text-sm transition-colors">← Orders</a>
        <span className="text-slate-300">/</span>
        <span className="text-sm font-mono font-semibold text-slate-900">{order.reference}</span>
      </div>

      <div className="grid gap-4">
        {/* Customer & order info */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Order Info</span>
          </div>
          <div className="divide-y divide-slate-100">
            {[
              { label: 'Customer', value: `${order.customer_name} · ${order.customer_email}${order.customer_phone ? ` · ${order.customer_phone}` : ''}` },
              { label: 'Product', value: productLabel },
              { label: 'Amount', value: `৳${order.total_price_bdt.toLocaleString()}` },
              { label: 'Payment Method', value: order.payment_method.replace('_', ' ') },
              { label: 'Payment Reference', value: order.payment_reference ?? '—' },
              { label: 'Status', value: order.status.replace('_', ' ') },
              { label: 'Created', value: new Date(order.created_at).toLocaleString('en-GB') },
            ].map(({ label, value }) => (
              <div key={label} className="px-5 py-3 flex gap-4 text-sm">
                <span className="text-slate-400 w-36 flex-shrink-0">{label}</span>
                <span className="font-medium text-slate-900">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment proof */}
        {proofUrl && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Payment Proof</span>
            </div>
            <div className="p-5">
              <a href={proofUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                View uploaded proof ↗
              </a>
              {proofUrl.match(/\.(jpg|jpeg|png|webp)$/i) && (
                <div className="mt-3 rounded-xl overflow-hidden border border-slate-200 max-w-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={proofUrl} alt="Payment proof" className="w-full object-contain max-h-64" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Fulfillment screenshot (if fulfilled) */}
        {fulfillmentScreenshotUrl && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Fulfillment Screenshot</span>
            </div>
            <div className="p-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 max-w-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fulfillmentScreenshotUrl} alt="Fulfillment screenshot" className="w-full object-contain max-h-64" />
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <OrderActions order={order} />
      </div>
    </div>
  )
}
