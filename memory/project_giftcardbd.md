---
name: project-giftcardbd
description: Core facts about the giftcardbd webapp — stack, design, workflow after rewrite to Next.js + Supabase
metadata:
  type: project
---

GiftCard BD is a webapp for selling US gift cards (Apple, Google Play, and custom requests) to Bangladeshi customers paying via bKash/Nagad/bank transfer.

**Rewritten** from Python/FastAPI to Next.js + Supabase (June 2026). Everything is manual — no automation, no email, no Celery.

## Stack
- Next.js 16 (App Router), TypeScript, Tailwind CSS
- Supabase (Postgres + Auth + Storage)
- `@supabase/ssr` for server/client split

## Dev
- `npm run dev` → http://localhost:3000
- Supabase credentials in `.env.local`
- Run `supabase/schema.sql` in Supabase SQL editor to set up DB + seed products

## Key flows
- Customer: browse → checkout (2-step: details → payment proof upload) → order status page at `/orders/[ref]`
- Admin: `/admin` orders table → `/admin/orders/[id]` → verify payment OR reject → paste gift card code + optional screenshot → fulfilled
- No email: customer bookmarks order status URL or uses `/track` page

## Simplified data model (Supabase)
- `products`: brand, denomination, price_bdt, active
- `orders`: customer info, product_id (or custom_request), payment proof URL, status, gift_card_code (admin pastes), fulfillment_screenshot_url

## Admin auth
- Supabase Auth (email + password)
- Create admin user in Supabase Dashboard → Authentication → Users
