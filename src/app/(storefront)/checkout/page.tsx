import { Suspense } from 'react'
import CheckoutForm from './CheckoutForm'

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-2xl mx-auto px-4 py-12 text-center text-slate-400">Loading…</div>}>
      <CheckoutForm />
    </Suspense>
  )
}
