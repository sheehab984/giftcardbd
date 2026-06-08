import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { Resend } from 'resend'

const ADMIN_EMAIL = 'sheehabpranto@gmail.com'
const RATE_LIMIT = 2
const RATE_WINDOW_MS = 5 * 60 * 1000

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { customer_name, customer_email, customer_phone, payment_method,
            payment_reference, proof_file_url, product_id, custom_request, custom_amount } = body

    if (!customer_name?.trim() || !customer_email?.trim() || !payment_method) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Client IP (Vercel sets x-forwarded-for)
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
            ?? request.headers.get('x-real-ip')
            ?? 'unknown'

    const supabase = await createServiceClient()

    // Rate limit: max 2 orders per 5 minutes per IP
    const windowStart = new Date(Date.now() - RATE_WINDOW_MS).toISOString()
    const { count } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('ip_address', ip)
      .gte('created_at', windowStart)

    if ((count ?? 0) >= RATE_LIMIT) {
      return NextResponse.json(
        { error: 'Too many orders submitted. Please wait a few minutes before trying again.' },
        { status: 429 }
      )
    }

    // Look up price server-side — never trust the client
    let total_price_bdt = 0
    let productLabel = custom_request?.trim() ?? 'Custom gift card'

    if (product_id) {
      const { data: product } = await supabase
        .from('products')
        .select('price_bdt, brand, denomination')
        .eq('id', product_id)
        .eq('active', true)
        .single()

      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 400 })
      }
      total_price_bdt = product.price_bdt
      productLabel = `${product.brand === 'APPLE' ? 'Apple' : 'Google Play'} Gift Card $${product.denomination} USD`
    } else {
      total_price_bdt = parseFloat(custom_amount) || 0
    }

    // Create order
    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        customer_name: customer_name.trim(),
        customer_email: customer_email.toLowerCase().trim(),
        customer_phone: customer_phone?.trim() || null,
        product_id: product_id || null,
        custom_request: custom_request?.trim() || null,
        total_price_bdt,
        payment_method,
        payment_reference: payment_reference?.trim() || null,
        proof_file_url: proof_file_url || null,
        status: 'PAYMENT_SUBMITTED',
        ip_address: ip,
      })
      .select()
      .single()

    if (error || !order) {
      console.error('Order insert error:', error)
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
    }

    // Email notification — fire-and-forget, don't block the response
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY)
      const adminUrl = `https://giftcardbd.vercel.app/admin/orders/${order.id}`
      resend.emails.send({
        from: 'onboarding@resend.dev',
        to: ADMIN_EMAIL,
        subject: `New Order ${order.reference} — ${productLabel}`,
        html: buildEmail(order, productLabel, adminUrl),
      }).catch(err => console.error('Email error:', err))
    }

    return NextResponse.json({ reference: order.reference })
  } catch (err) {
    console.error('API error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

function buildEmail(order: Record<string, unknown>, productLabel: string, adminUrl: string) {
  const rows = [
    ['Customer', order.customer_name as string],
    ['Email', order.customer_email as string],
    ...(order.customer_phone ? [['Phone', order.customer_phone as string]] : []),
    ['Product', productLabel],
    ['Payment', (order.payment_method as string).replace(/_/g, ' ')],
    ...(order.payment_reference ? [['Txn ID', order.payment_reference as string]] : []),
    ['Amount', order.total_price_bdt ? `৳${(order.total_price_bdt as number).toLocaleString()}` : 'TBD'],
  ]

  const tableRows = rows.map(([label, value], i) =>
    `<tr style="background:${i % 2 === 0 ? '#f8fafc' : '#ffffff'}">
      <td style="padding:10px 14px;color:#64748b;font-size:14px;width:130px;border-top:1px solid #e2e8f0">${label}</td>
      <td style="padding:10px 14px;font-size:14px;font-weight:${label === 'Product' ? '600' : '400'};border-top:1px solid #e2e8f0;font-family:${label === 'Txn ID' ? 'monospace' : 'inherit'}">${value}</td>
    </tr>`
  ).join('')

  return `
    <div style="font-family:-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#ffffff">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;color:#1e293b;font-size:20px">New Order Received</h2>
        <p style="margin:0;color:#64748b;font-size:14px">Reference: <strong style="font-family:monospace;color:#4f46e5">${order.reference}</strong></p>
      </div>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
        ${tableRows}
      </table>
      <div style="margin-top:24px">
        <a href="${adminUrl}"
           style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px">
          Review Order →
        </a>
      </div>
      <p style="color:#cbd5e1;font-size:12px;margin-top:32px">GiftCard BD · ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })} (BD time)</p>
    </div>
  `
}
