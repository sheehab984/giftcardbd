export type Brand = 'APPLE' | 'GOOGLE_PLAY' | 'OTHER'
export type PaymentMethod = 'BKASH' | 'NAGAD' | 'BANK_TRANSFER'
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAYMENT_SUBMITTED'
  | 'VERIFIED'
  | 'FULFILLED'
  | 'REJECTED'

export interface Product {
  id: string
  brand: Brand
  name: string
  denomination: number
  price_bdt: number
  active: boolean
  sort_order: number
  created_at: string
}

export interface Order {
  id: string
  reference: string
  customer_name: string
  customer_email: string
  customer_phone: string | null
  product_id: string | null
  custom_request: string | null
  total_price_bdt: number
  payment_method: PaymentMethod
  payment_reference: string | null
  proof_file_url: string | null
  status: OrderStatus
  rejection_reason: string | null
  gift_card_code: string | null
  fulfillment_note: string | null
  fulfillment_screenshot_url: string | null
  created_at: string
  updated_at: string
  products?: Product
}
