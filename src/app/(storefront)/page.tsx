import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Product } from '@/types'
import { ArrowRight, Shield, Zap, Clock, MessageCircle } from 'lucide-react'
import { AppleLogo, GooglePlayLogo } from '@/components/ui/BrandLogos'

export const revalidate = 60

async function getProducts() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('products')
    .select('*')
    .eq('active', true)
    .order('sort_order')
  return (data ?? []) as Product[]
}

function ProductCard({ product }: { product: Product }) {
  const isApple = product.brand === 'APPLE'
  return (
    <Link
      href={`/checkout?product=${product.id}`}
      className="group bg-white rounded-2xl border border-slate-200 p-6 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-100 transition-all duration-200 flex flex-col items-center text-center cursor-pointer"
    >
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${isApple ? 'bg-slate-900' : 'bg-white border-2 border-slate-100'}`}>
        {isApple
          ? <AppleLogo className="w-7 h-7" />
          : <GooglePlayLogo className="w-8 h-8" />
        }
      </div>
      <div className="text-3xl font-bold text-slate-900 mb-1">
        ${product.denomination}
      </div>
      <div className="text-xs text-slate-400 uppercase tracking-widest mb-4">USD</div>
      <div className="w-full bg-indigo-50 rounded-xl py-2.5 mb-4 flex items-center justify-center gap-1.5 text-indigo-500 text-sm">
        <MessageCircle className="w-3.5 h-3.5" />
        <span className="font-medium">Ask for price</span>
      </div>
      <div className="w-full bg-indigo-600 group-hover:bg-indigo-700 text-white rounded-xl py-2.5 text-sm font-semibold transition-colors flex items-center justify-center gap-2">
        Order Now <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </Link>
  )
}

export default async function HomePage() {
  const products = await getProducts()
  const apple = products.filter(p => p.brand === 'APPLE')
  const google = products.filter(p => p.brand === 'GOOGLE_PLAY')

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-800/50 text-indigo-200 text-sm font-medium px-4 py-1.5 rounded-full mb-6 border border-indigo-700/50">
            <Zap className="w-3.5 h-3.5" /> Instant digital delivery
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 leading-tight">
            US Gift Cards for<br />
            <span className="text-indigo-400">Bangladesh</span>
          </h1>
          <p className="text-indigo-200 text-lg mb-8 max-w-xl mx-auto">
            Apple App Store &amp; Google Play gift cards. Pay with bKash, Nagad, or bank transfer — no international card needed.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-indigo-300">
            <span className="flex items-center gap-1.5"><Shield className="w-4 h-4" /> Verified codes</span>
            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> Delivered within hours</span>
            <span className="flex items-center gap-1.5"><Zap className="w-4 h-4" /> bKash · Nagad · Bank</span>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        {/* Apple */}
        {apple.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center">
                <AppleLogo className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Apple Gift Card</h2>
                <p className="text-sm text-slate-500">App Store, Apple TV, Music &amp; more</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {apple.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}

        {/* Google Play */}
        {google.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-white border-2 border-slate-100 rounded-xl flex items-center justify-center shadow-sm">
                <GooglePlayLogo className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Google Play Gift Card</h2>
                <p className="text-sm text-slate-500">Apps, games, movies &amp; more on Android</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {google.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}

        {/* Custom request */}
        <section className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 rounded-2xl p-8 text-center">
          <div className="text-3xl mb-3">🎁</div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">Need a different gift card?</h3>
          <p className="text-slate-600 text-sm mb-6 max-w-md mx-auto">
            Steam, PlayStation, Xbox, Amazon, Netflix and more — just tell us what you need.
          </p>
          <Link
            href="/checkout?custom=1"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
          >
            Request Any Gift Card <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* How it works */}
        <section className="mt-20">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-12">How it works</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Choose & Order', desc: 'Pick your gift card denomination and fill in your details.' },
              { step: '02', title: 'Pay & Submit Proof', desc: 'Send the amount via bKash, Nagad, or bank transfer and upload your receipt.' },
              { step: '03', title: 'Receive Your Code', desc: 'We verify your payment and deliver the gift card code to your order page.' },
            ].map(({ step, title, desc }) => (
              <div key={step} className="text-center">
                <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-sm font-bold mx-auto mb-4">{step}</div>
                <h3 className="font-bold text-slate-900 mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
