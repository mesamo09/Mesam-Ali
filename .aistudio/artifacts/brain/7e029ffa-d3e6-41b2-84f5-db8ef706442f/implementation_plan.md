# Multi-Vendor Marketplace Architecture: Mesam Enterprises

Architectural blueprint to transform the Mesam Enterprises single-merchant store into a multi-vendor automotive accessories marketplace. Independent automotive accessory vendors register, undergo identity/banking verification, and list catalog items, while Mesam Enterprises provides the unified storefront, manages centralized customer payment escrow, routes sub-orders to individual sellers for direct parcel dispatch, and deducts an automated 5% platform commission upon completion.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural parameters have been confirmed based on your requirements and provide the foundation for the database schema, checkout mathematics, and financial ledgers:

- **Confirmed Decision 1: Parcel Shipping Allocation**: Customers purchasing items from multiple independent sellers in a single checkout cart will have independent shipping fees calculated and attributed per vendor parcel (e.g., Seller A parcel shipping + Seller B parcel shipping = total order shipping fee). Each seller receives 100% of their allocated shipping fee to cover courier fulfillment (TCS, Trax, Leopard).
- **Confirmed Decision 2: 5% Commission & Escrow Clearance**: Seller net balances ($95\%$ of item subtotal $+$ shipping reimbursement) are placed in escrow and released for settlement payout **7 days post-delivery confirmation**, ensuring customer return and inspection windows elapse prior to disbursement.
- **Confirmed Decision 3: Seller Onboarding & KYC**: Seller accounts require submission of CNIC (Computerized National Identity Card), verified Pakistani phone number, business/store trade name, and a verified Bank IBAN / account title. Listings remain in a pending state until manual administrator review and approval.

---

## 1. Overview & Core Concept

### What It Does
Mesam Enterprises transforms from a single-vendor retail catalog into an automotive marketplace ecosystem where:
1. **Customers** browse automotive parts across verified third-party vendors, filter by vehicle compatibility, checkout through a single unified payment flow (Meezan Bank, JazzCash, Easypaisa, or Cash on Delivery), and track distinct parcels dispatched by different sellers.
2. **Sellers** obtain a dedicated Vendor Portal to register their store, submit KYC documentation, list products with vehicle fitment tags, manage inventory, view sub-orders specifically routed to their store, print packing slips, update courier tracking numbers, and request settlement payouts of their cleared balances.
3. **Platform Administrators (Mesam Enterprises)** maintain catalog quality control, verify vendor identity and banking details, confirm customer payment receipts, supervise dispute/return claims, deduct 5% platform commission on completed item sales, and disburse bank transfers to vendors.

### Target Audience & Personas
- **Automotive Enthusiasts & Vehicle Owners (Pakistan)**: Seeking interior, exterior, LED lighting, dashcams, and detailing gear tailored to local vehicle models (Corolla, Civic, Swift, Sportage, Alto, Yaris, Hilux).
- **Automotive Aftermarket Sellers & Workshops**: Importers, traders, and accessory shops across Montgomery Road (Lahore), Plaza (Karachi), and Rawalpindi seeking e-commerce reach without building bespoke infrastructure.
- **Mesam Enterprises Marketplace Operators**: Platform administrators operating an asset-light marketplace model without inventory holding costs or warehousing overhead.

---

## 2. User Experience & Visual Design

### Key User Flows

```
[Customer Journey]
Home / Catalog ──► Add Items (Multi-Seller) ──► Unified Checkout ──► Central Payment ──► Track Independent Parcels
                                                     │
                                                     ▼
                                            [Split Sub-Orders]
                                            ┌────────┴────────┐
                                            ▼                 ▼
                                    Seller 1 Order    Seller 2 Order
                                    (Dispatched)      (Dispatched)

[Seller Journey]
Register / KYC ──► Admin Approval ──► List Accessories ──► Fulfill Sub-Order ──► 7-Day Hold ──► Bank IBFT Payout
```

1. **Storefront & Product Discovery**:
   - Each product card prominently features the automotive item image, vehicle compatibility, price in PKR (`Rs.`), and a clean inline text badge: `Sold by [Store Name] · Lahore / Karachi`.
   - Category filtering retains quick-action automotive filters (`Interior`, `Exterior`, `Lighting`, `Electronics`, `Car Care`).
   - Vehicle selector bar (`Make`, `Model`, `Year`) persists across the catalog to guarantee parts fitment.
2. **Multi-Vendor Cart & Transparent Breakdown**:
   - Cart groups items by fulfilling seller:
     - `Parcel 1 of 2: Apex Auto Works (Dispatched from Lahore)` $\to$ Items, Subtotal, Delivery Fee.
     - `Parcel 2 of 2: TurboTech PK (Dispatched from Karachi)` $\to$ Items, Subtotal, Delivery Fee.
   - Summary display: Product Subtotal $+$ Itemized Courier Charges $-$ Promo Discounts $=$ Grand Total.
3. **Seller Workspace / Vendor Dashboard**:
   - Clean, focused interface with tabbed views:
     - **Overview**: Active orders, pending shipments, 30-day net sales, escrow balance, cleared payout balance.
     - **Products & Stock**: Inventory table with inline stock counters, price editor, image gallery, and vehicle fitment tags.
     - **Orders & Shipments**: Fulfill sub-orders, assign tracking numbers (TCS/Leopard/Trax/Call Courier), and generate packing slips.
     - **Finances & Ledgers**: Itemized earnings breakdown showing Gross Sale $\to$ Less 5% Commission $\to$ Plus Shipping $\to$ Escrow Clearance Date $\to$ Settled Bank Payout status.
     - **Store Profile & KYC**: Manage store name, contact phone, pickup address, CNIC, and Bank IBAN.
4. **Platform Administration Suite**:
   - Vendor verification pipeline (review CNIC, store details, approve/reject with reason).
   - Central payment verification (validate customer Meezan/JazzCash/Easypaisa transaction reference IDs).
   - Marketplace financials (total Gross Merchandise Value, 5% Mesam Enterprises revenue, seller liabilities).
   - Global catalog supervision.

### Visual Identity & Theme
- **Aesthetic Direction**: High-performance dark automotive cockpit (Carbon slate `#090D16`, cockpit charcoal `#111827`, hairline borders `#1F2937`) paired with racing amber/crimson accents (`#E11D48` / `#F59E0B`) for high-intent actions.
- **Typography**: Display/Headings in `Plus Jakarta Sans` or `Barlow Condensed` for athletic structure; body prose in `DM Sans` or `Public Sans`; financial figures and order numbers strictly formatted in tabular figures (`font-mono tabular-nums`).
- **Anti-Slop Discipline**:
  - No floating pill badges or colored capsule clutter; metadata rendered with clean typographic separators (`Rs. 4,800 · Sold by AutoTrend · In Stock`).
  - No fake metrics or decorative pulsing dots.
  - Generous padding and single-elevation card depth.

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Order Splitting Architecture (Parent Order vs. Seller Sub-Orders)
- **Chosen Approach**: Two-tier order model:
  - `orders` (Parent): Represents the customer checkout session, central payment status, and grand total.
  - `seller_orders` (Sub-Orders): Created automatically upon checkout for each unique seller in the cart. Contains only that seller's items, the seller's specific shipping fee, seller fulfillment status (`Pending`, `Processing`, `Shipped`, `Delivered`), courier name, and parcel tracking number.
- **Why**: Allows independent fulfillment. If Seller A ships a spoiler via TCS from Lahore and Seller B ships floor mats via Leopard from Karachi, both can update statuses, provide tracking, and trigger independent delivery workflows without blocking each other.
- **Alternatives Considered**: Single order with item-level tracking flags. Rejected because it complicates customer parcel tracking, invoice generation, dispute resolution, and seller permissions.

### Decision 2: Commission Calculation & Escrow Mechanics
- **Chosen Approach**: Item-level and sub-order-level commission ledger.
  - Commission formula:
    $$\text{Commission Amount} = \text{Item Subtotal} \times 0.05$$
    $$\text{Seller Gross Item Earnings} = \text{Item Subtotal} \times 0.95$$
    $$\text{Seller Total Credit} = \text{Seller Gross Item Earnings} + \text{Seller Shipping Fee}$$
  - Funds remain in status `Escrowed` upon order payment.
  - Once the sub-order status transitions to `Delivered`, a 7-day maturation timer begins. On Day 8, funds automatically transition to `Available for Payout`.
- **Why**: Protects Mesam Enterprises from merchant default or customer dispute clawbacks. If a customer returns a defective or counterfeit item within the 7-day inspection window, the platform has not yet disbursed funds to the seller.

### Decision 3: Handling Cash on Delivery (COD) in a Multi-Vendor Environment
- **Chosen Approach**: In Phase 1, COD orders for multi-vendor carts are settled via courier COD accounts. The seller ships under their own courier booking or platform booking; if the seller collects COD directly from courier, the seller owes Mesam Enterprises the 5% commission, which is deducted from their digital escrow balance or invoiced. For maximum financial control, **prepaid digital orders (Meezan / JazzCash / Easypaisa) are prioritized and recommended**.

---

## 4. Technical Architecture & PostgreSQL Data Strategy

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        MESAM ENTERPRISES CLIENT                        │
│                                                                        │
│   ┌─────────────────────┐  ┌─────────────────────┐  ┌──────────────┐   │
│   │  Customer Storefront│  │   Seller Dashboard  │  │ Admin Console│   │
│   │  - Product Catalog  │  │   - Product Listing │  │ - KYC Approvals│ │
│   │  - Multi-Seller Cart│  │   - Sub-Order Queue │  │ - TRX Audits  │  │
│   │  - Checkout & Pay   │  │   - Payout Requests │  │ - Commission  │  │
│   └──────────┬──────────┘  └──────────┬──────────┘  └───────┬──────┘   │
└──────────────┼────────────────────────┼─────────────────────┼──────────┘
               │                        │                     │
               ▼                        ▼                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       SUPABASE POSTGRESQL & AUTH                       │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │ Identity & Roles: auth.users ──► public.profiles (role: cust/  │   │
│   │ seller/admin) ──► public.seller_profiles (KYC, Bank IBAN)      │   │
│   └────────────────────────────────────────────────────────────────┘   │
│                                  │                                     │
│   ┌──────────────────────────────┴─────────────────────────────────┐   │
│   │ Catalog: public.categories ──► public.products (seller_id)     │   │
│   └──────────────────────────────┬─────────────────────────────────┘   │
│                                  │                                     │
│   ┌──────────────────────────────┴─────────────────────────────────┐   │
│   │ Checkout: public.orders (Parent)                               │   │
│   │            ├──► public.seller_orders (Sub-Order per seller)    │   │
│   │            │     └──► public.order_items (Items + 5% comm)     │   │
│   │            ├──► public.payment_records (TRX proof & audit)     │   │
│   │            └──► public.commission_ledgers (7-day escrow hold) │   │
│   │                                                                │   │
│   │ Payouts: public.seller_payouts (Batch settlements via IBFT)    │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

### Complete Multi-Vendor Relational Schema

```sql
-- 1. ROLE ENUM & ENHANCED PROFILES
CREATE TYPE user_role_type AS ENUM ('customer', 'seller', 'admin');
CREATE TYPE seller_status_type AS ENUM ('pending_approval', 'approved', 'suspended', 'rejected');
CREATE TYPE sub_order_status_type AS ENUM ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned');
CREATE TYPE escrow_status_type AS ENUM ('held_escrow', 'available_for_payout', 'settled_paid', 'refunded_cancelled');

-- Link to auth.users
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS role user_role_type DEFAULT 'customer',
  ADD COLUMN IF NOT EXISTS is_seller BOOLEAN DEFAULT FALSE;

-- 2. SELLER PROFILES & KYC TABLE
CREATE TABLE IF NOT EXISTS public.seller_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  store_name TEXT NOT NULL UNIQUE,
  store_slug TEXT NOT NULL UNIQUE,
  store_phone TEXT NOT NULL,
  support_email TEXT NOT NULL,
  city TEXT NOT NULL,
  dispatch_address TEXT NOT NULL,
  cnic_number TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  bank_account_title TEXT NOT NULL,
  bank_iban TEXT NOT NULL,
  status seller_status_type DEFAULT 'pending_approval',
  rejection_reason TEXT,
  rating NUMERIC(3, 2) DEFAULT 5.0,
  total_completed_orders INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PRODUCTS (Scoped to Seller)
ALTER TABLE public.products 
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS dispatch_city TEXT DEFAULT 'Lahore',
  ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT TRUE;

-- 4. PARENT ORDERS (Customer Checkout Record)
-- Retains customer info, grand totals, and parent payment status
-- (Existing table public.orders is preserved for backward compatibility)

-- 5. SELLER SUB-ORDERS (Per-Seller Routing & Dispatch)
CREATE TABLE IF NOT EXISTS public.seller_orders (
  id TEXT PRIMARY KEY, -- e.g. ME-8492-S1, ME-8492-S2
  parent_order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  subtotal_amount NUMERIC(10, 2) NOT NULL CHECK (subtotal_amount >= 0),
  shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  commission_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- 5% of subtotal
  seller_net_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- (subtotal * 0.95) + shipping
  status sub_order_status_type DEFAULT 'pending',
  courier_name TEXT, -- TCS, Leopard, Trax, Call Courier, etc.
  tracking_number TEXT,
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  escrow_release_date TIMESTAMPTZ, -- delivered_at + INTERVAL '7 days'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ORDER ITEMS (Attached to both Parent Order and Seller Sub-Order)
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES public.seller_profiles(id),
  ADD COLUMN IF NOT EXISTS seller_order_id TEXT REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(4, 3) DEFAULT 0.050, -- 5.0%
  ADD COLUMN IF NOT EXISTS commission_amount NUMERIC(10, 2) DEFAULT 0.00;

-- 7. COMMISSION & ESCROW LEDGER
CREATE TABLE IF NOT EXISTS public.commission_ledgers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_order_id TEXT NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  subtotal NUMERIC(10, 2) NOT NULL,
  commission_rate NUMERIC(4, 3) DEFAULT 0.050,
  platform_fee NUMERIC(10, 2) NOT NULL, -- 5%
  seller_payout_amount NUMERIC(10, 2) NOT NULL, -- 95% + shipping
  status escrow_status_type DEFAULT 'held_escrow',
  available_at TIMESTAMPTZ,
  settled_at TIMESTAMPTZ,
  payout_reference TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. SELLER PAYOUT SETTLEMENTS (Batch Payout Receipts)
CREATE TABLE IF NOT EXISTS public.seller_payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  bank_name TEXT NOT NULL,
  bank_account_title TEXT NOT NULL,
  bank_iban TEXT NOT NULL,
  ibft_reference TEXT NOT NULL, -- Bank 1Link / IBFT Transaction Number
  processed_by UUID REFERENCES auth.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Row Level Security (RLS) Policy Specifications

| Entity | Customer Role | Seller Role | Admin Role |
| :--- | :--- | :--- | :--- |
| **`seller_profiles`** | `SELECT` public store details (name, city, rating). | `SELECT`, `UPDATE` own profile (cannot change approval status). | Full `ALL` permissions (approve, suspend, edit). |
| **`products`** | `SELECT` where `is_approved = true` & `stock > 0`. | `SELECT`, `INSERT`, `UPDATE`, `DELETE` own products (`seller_id = auth.uid()`). | Full `ALL` permissions across all seller products. |
| **`orders` (Parent)** | `SELECT` own orders (`user_id = auth.uid()`), `INSERT` at checkout. | No direct access to customer parent order. | Full `ALL` access to all orders. |
| **`seller_orders` (Sub-Orders)** | `SELECT` sub-orders where parent belongs to customer. | `SELECT`, `UPDATE` fulfillment status/tracking on own sub-orders (`seller_id = auth.uid()`). | Full `ALL` access across all seller orders. |
| **`order_items`** | `SELECT` items in customer's own order. | `SELECT` items where `seller_id = auth.uid()`. | Full `ALL` access. |
| **`commission_ledgers`** | No access. | `SELECT` read-only for own ledger records. | Full `ALL` access to audit and update escrow. |
| **`seller_payouts`** | No access. | `SELECT` read-only history of payouts received. | Full `ALL` access to create IBFT payout entries. |

---

## 5. Pakistan Payment Gateways & Settlement Workflow

### Interim Manual Transfers (Available Immediately)
- **Meezan Bank Internet Banking / Raast / IBFT**:
  - Customer transfers payment to the central Mesam Enterprises official account.
  - Customer submits the 6-to-12 digit Transaction Reference (TRX ID).
  - Admin verifies fund arrival on mobile banking/statement, then marks `payment_status = 'Paid'`.
  - Sub-orders are immediately flipped to `Processing` for sellers to pack and dispatch.
- **JazzCash & Easypaisa Direct Wallet Transfer**:
  - Customer transfers to official business wallet number or Till ID.
  - Submits Transaction ID (TID) received via SMS.
  - Admin audits and verifies in dashboard.

### Formal Merchant Payment Gateways (Requires Business Approval)
To automate real-time verification and eliminate manual TRX audits, the following gateway options exist in Pakistan:

```
┌─────────────────┬──────────────────────┬───────────────────────────────────────────┐
│ Gateway Provider│ Settlement Speed     │ Business Requirements & Prerequisites     │
├─────────────────┼──────────────────────┼───────────────────────────────────────────┤
│ PayFast         │ T+1 to T+2 Business  │ Registered Business / NTN, Bank Account,  │
│ (APPS Pakistan) │ Days                 │ CNIC, Website with Terms & Return Policy  │
├─────────────────┼──────────────────────┼───────────────────────────────────────────┤
│ Safepay PK      │ T+2 Business Days    │ Active NTN, Bank Certificate, Verification│
│ (Card & Wallets)│                      │ of Business Operations & Physical Office  │
├─────────────────┼──────────────────────┼───────────────────────────────────────────┤
│ JazzCash /      │ Daily batch into     │ Corporate JazzCash / Easypaisa Merchant   │
│ Easypaisa Direct│ Merchant Wallet      │ Account Agreement & Static IP Whitelist   │
├─────────────────┼──────────────────────┼───────────────────────────────────────────┤
│ Meezan IPG      │ Direct to Account    │ Corporate Account with Meezan Bank,       │
│ (Cybersource)   │                      │ Security Deposit / Audited Financials     │
└─────────────────┴──────────────────────┴───────────────────────────────────────────┘
```

> [!NOTE]
> The application code will be structured with a clean **Payment Gateway Adapter Interface**. This ensures seamless switching from the current manual TRX verification mode to Safepay/PayFast webhooks without altering database schemas or customer order workflows.

---

## 6. Implementation Stages (Zero-Downtime Migration)

To guarantee that your live Vercel deployment at `https://mesam-ali.vercel.app/` remains stable throughout development, the transformation will be executed in four self-contained stages:

### Phase 1: Database Schema Expansion (Non-Breaking)
- Execute the SQL migration in Supabase SQL Editor.
- Create default system seller profile: `Mesam Enterprises (Official Direct)`.
- Associate all existing products with the official store ID so no catalog items disappear.
- Existing single-vendor orders remain intact.

### Phase 2: Seller Portal & Multi-Vendor State Model
- Implement `SellerDashboardView.tsx` with tabs for KYC submission, catalog management, sub-order fulfillment, and payout ledger.
- Update `StoreContext.tsx` to handle multi-seller cart calculations:
  - Group cart items by `seller_id`.
  - Calculate per-seller parcel delivery fees.
  - Compute 5% platform commission and 95% seller net amounts.
- Add "Sold by [Seller Name]" and dispatch location to product cards and product detail modals.

### Phase 3: Order Routing & Split Sub-Order Generation
- Update `placeOrder()` to atomically generate:
  - 1 Parent `Order`
  - $N$ `SellerOrder` records (one per unique vendor in the cart)
  - Split `OrderItem` records mapped to their respective `seller_order_id`
  - $N$ `CommissionLedger` entries with status `held_escrow`
- Customer tracking view enhanced to show individual parcel statuses with carrier tracking codes.

### Phase 4: Financial Settlement & Admin Verification
- Admin panel upgraded to verify seller KYC applications.
- Ledger maturation automated: sub-orders marked `Delivered` compute `escrow_release_date = delivery_date + 7 days`.
- Payout ledger view allowing admins to record Bank IBFT reference numbers when disbursing cleared funds to sellers.

---

## 7. Required Environment Variables (.env)

```env
# Supabase Configuration (Client-safe)
VITE_SUPABASE_URL="https://your-supabase-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"

# Platform Marketplace Settings
VITE_PLATFORM_COMMISSION_RATE="0.05"
VITE_ESCROW_HOLD_DAYS="7"
VITE_DEFAULT_SHIPPING_PER_SELLER="250"
```

---

## 8. Clear Distinction: Ready Now vs. Business Prerequisites

| Feature | Status | What Is Required |
| :--- | :--- | :--- |
| Multi-vendor database schema & RLS | **Ready Now** | Can be executed immediately via Supabase SQL. |
| Seller registration & KYC collection UI | **Ready Now** | Frontend forms collecting CNIC, phone, store details, and IBAN. |
| Multi-seller cart & per-parcel shipping | **Ready Now** | Implemented directly in React client state and checkout modal. |
| Sub-order routing & courier tracking | **Ready Now** | Sellers update TCS/Trax/Leopard tracking in their portal. |
| 5% commission math & 7-day escrow ledger | **Ready Now** | Automated calculations and status transitions in PostgreSQL. |
| Manual Pakistan payment verification | **Ready Now** | Meezan Bank, JazzCash, Easypaisa TRX ID submission and audit. |
| Automated Credit Card / Debit Card IPG | **Requires Business Onboarding** | Mesam Enterprises must register an NTN with FBR and contract with PayFast or Safepay. |
| Automated 1Link IBFT direct seller payouts | **Requires Banking Integration** | Currently recorded manually via IBFT reference; automated API requires corporate 1Link host-to-host approval. |
