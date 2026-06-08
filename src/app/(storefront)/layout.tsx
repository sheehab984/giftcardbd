import Header from '@/components/ui/Header'

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {children}
      </main>
      <footer className="bg-slate-900 text-slate-400 py-10 mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center text-sm">
          <p className="font-semibold text-white mb-1">GiftCard BD</p>
          <p>US Apple &amp; Google Play gift cards delivered instantly · Powered by bKash, Nagad &amp; bank transfer</p>
        </div>
      </footer>
    </div>
  )
}
