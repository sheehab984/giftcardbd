'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Order } from '@/types'
import { CheckCircle, XCircle, Upload, Loader2, CheckCircle2 } from 'lucide-react'

export default function OrderActions({ order }: { order: Order }) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [giftCode, setGiftCode] = useState(order.gift_card_code ?? '')
  const [fulfillNote, setFulfillNote] = useState(order.fulfillment_note ?? '')
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null)

  const supabase = createClient()

  async function verify() {
    setLoading('verify')
    await supabase.from('orders').update({ status: 'VERIFIED' }).eq('id', order.id)
    setLoading(null)
    router.refresh()
  }

  async function reject() {
    setLoading('reject')
    await supabase.from('orders').update({ status: 'REJECTED', rejection_reason: rejectReason || null }).eq('id', order.id)
    setLoading(null)
    router.refresh()
  }

  async function fulfill() {
    if (!giftCode.trim()) return
    setLoading('fulfill')

    let screenshotPath: string | null = null
    if (screenshotFile) {
      const ext = screenshotFile.name.split('.').pop()
      const path = `${order.id}-${Date.now()}.${ext}`
      const { data } = await supabase.storage.from('fulfillment').upload(path, screenshotFile)
      if (data) screenshotPath = data.path
    }

    await supabase.from('orders').update({
      status: 'FULFILLED',
      gift_card_code: giftCode.trim(),
      fulfillment_note: fulfillNote.trim() || null,
      fulfillment_screenshot_url: screenshotPath,
    }).eq('id', order.id)

    setLoading(null)
    router.refresh()
  }

  if (order.status === 'FULFILLED') {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
        <div>
          <p className="font-semibold text-emerald-800 text-sm">Order fulfilled</p>
          <p className="text-emerald-700 text-xs mt-0.5 font-mono">{order.gift_card_code}</p>
        </div>
      </div>
    )
  }

  if (order.status === 'REJECTED') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center gap-3">
        <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
        <p className="text-red-700 text-sm font-medium">Order rejected{order.rejection_reason ? `: ${order.rejection_reason}` : ''}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Verify / Reject — for PAYMENT_SUBMITTED orders */}
      {order.status === 'PAYMENT_SUBMITTED' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900 mb-4 text-sm">Verify Payment</h3>
          <div className="flex gap-3">
            <button onClick={verify} disabled={!!loading}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors">
              {loading === 'verify' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Mark Verified
            </button>
            <button onClick={() => setShowReject(r => !r)} disabled={!!loading}
              className="flex-1 border border-red-200 hover:bg-red-50 text-red-600 font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors">
              <XCircle className="w-4 h-4" /> Reject
            </button>
          </div>
          {showReject && (
            <div className="mt-4 space-y-3">
              <input value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                placeholder="Reason for rejection (optional)"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
              <button onClick={reject} disabled={!!loading}
                className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors">
                {loading === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Confirm Reject
              </button>
            </div>
          )}
        </div>
      )}

      {/* Fulfill — for VERIFIED orders (and also available for PAYMENT_SUBMITTED as a shortcut) */}
      {(order.status === 'VERIFIED' || order.status === 'PAYMENT_SUBMITTED') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900 mb-4 text-sm">Deliver Gift Card</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Gift Card Code *</label>
              <input value={giftCode} onChange={e => setGiftCode(e.target.value)}
                placeholder="Paste the gift card code here"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Note for customer (optional)</label>
              <input value={fulfillNote} onChange={e => setFulfillNote(e.target.value)}
                placeholder="e.g. Redeem at apple.com/redeem"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Screenshot (optional)</label>
              <label className={`flex items-center gap-3 border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors ${screenshotFile ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`}>
                <Upload className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="text-sm text-slate-500">{screenshotFile ? screenshotFile.name : 'Upload gift card screenshot'}</span>
                <input type="file" accept="image/*" className="hidden"
                  onChange={e => setScreenshotFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
            <button onClick={fulfill} disabled={!giftCode.trim() || !!loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors">
              {loading === 'fulfill' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Mark Fulfilled & Deliver Code
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
