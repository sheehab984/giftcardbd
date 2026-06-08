import { createClient } from '@/lib/supabase/server'
import { Order } from '@/types'
import Link from 'next/link'
import { Clock, CheckCircle, XCircle, AlertCircle, Package } from 'lucide-react'

const STATUS_BADGE: Record<string, { label: string; class: string }> = {
  PENDING_PAYMENT:   { label: 'Pending Payment',   class: 'bg-amber-100 text-amber-700' },
  PAYMENT_SUBMITTED: { label: 'Needs Review',       class: 'bg-blue-100 text-blue-700' },
  VERIFIED:          { label: 'Verified',           class: 'bg-indigo-100 text-indigo-700' },
  FULFILLED:         { label: 'Fulfilled',          class: 'bg-emerald-100 text-emerald-700' },
  REJECTED:          { label: 'Rejected',           class: 'bg-red-100 text-red-700' },
}

export default async function AdminOrdersPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('orders')
    .select('*, products(*)')
    .order('created_at', { ascending: false })
    .limit(100)

  const orders = (data ?? []) as Order[]
  const pending = orders.filter(o => o.status === 'PAYMENT_SUBMITTED').length

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Orders</h2>
          {pending > 0 && (
            <p className="text-sm text-amber-600 font-medium mt-0.5">{pending} order{pending > 1 ? 's' : ''} waiting for review</p>
          )}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No orders yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                {['Reference', 'Customer', 'Product', 'Amount', 'Method', 'Status', 'Date', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map(order => {
                const badge = STATUS_BADGE[order.status]
                const productLabel = order.products
                  ? `${order.products.brand === 'APPLE' ? 'Apple' : 'Google Play'} $${order.products.denomination}`
                  : order.custom_request?.slice(0, 24) ?? '—'
                return (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">{order.reference}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 truncate max-w-[140px]">{order.customer_name}</div>
                      <div className="text-slate-400 text-xs truncate max-w-[140px]">{order.customer_email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{productLabel}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">৳{order.total_price_bdt.toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-500">{order.payment_method.replace('_', ' ')}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${badge.class}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">
                      {new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${order.id}`}
                        className="text-indigo-600 hover:text-indigo-800 font-medium text-xs">
                        View →
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
