-- ==============================================================================
-- MESAM ENTERPRISES - POSTGRESQL & SUPABASE DATABASE SCHEMA
-- E-Commerce Platform for Car Accessories
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CUSTOM TYPES
DO $$ BEGIN
  CREATE TYPE order_status_type AS ENUM ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_status_type AS ENUM ('Pending Verification', 'Paid', 'Failed', 'Refunded');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 3. PROFILES TABLE (Linked to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  postal_code TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES public.categories(id) ON UPDATE CASCADE,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(10, 2),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image TEXT NOT NULL,
  rating NUMERIC(3, 2) DEFAULT 5.0,
  review_count INTEGER DEFAULT 0,
  description TEXT NOT NULL,
  features JSONB DEFAULT '[]'::jsonb,
  specifications JSONB DEFAULT '{}'::jsonb,
  compatible_vehicles JSONB DEFAULT '["Universal"]'::jsonb,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY, -- e.g. ME-8492
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT,
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  shipping_fee NUMERIC(10, 2) DEFAULT 0.00,
  discount_amount NUMERIC(10, 2) DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'Pending',
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pending Verification',
  tracking_number TEXT,
  estimated_delivery DATE,
  status_history JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_image TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

-- 8. PAYMENT RECORDS TABLE (Pakistan manual transfers & gateway logs)
CREATE TABLE IF NOT EXISTS public.payment_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  method TEXT NOT NULL, -- 'Meezan Bank Transfer', 'JazzCash', 'Easypaisa', 'Cash on Delivery (COD)'
  amount NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending Verification',
  transaction_reference TEXT, -- TRX ID / Bank Slip reference
  sender_account TEXT, -- Sender bank / phone number
  customer_notes TEXT,
  admin_notes TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  verified_by TEXT
);

-- 9. SHOPPING CARTS & ITEMS TABLE (Multi-device persistent cart)
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  UNIQUE (cart_id, product_id)
);

-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Public profiles are viewable by self or admin" ON public.profiles;
CREATE POLICY "Public profiles are viewable by self or admin"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- CATEGORIES & PRODUCTS POLICIES (Public read, admin write)
DROP POLICY IF EXISTS "Anyone can read categories" ON public.categories;
CREATE POLICY "Anyone can read categories"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Only admins can modify categories" ON public.categories;
CREATE POLICY "Only admins can modify categories"
  ON public.categories FOR ALL
  USING (public.is_admin());

DROP POLICY IF EXISTS "Anyone can read products" ON public.products;
CREATE POLICY "Anyone can read products"
  ON public.products FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Only admins can modify products" ON public.products;
CREATE POLICY "Only admins can modify products"
  ON public.products FOR ALL
  USING (public.is_admin());

-- ORDERS POLICIES
-- Customer can only see their own orders; Admins can see all orders
DROP POLICY IF EXISTS "Customers view own orders, admins view all" ON public.orders;
CREATE POLICY "Customers view own orders, admins view all"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users can create orders" ON public.orders;
CREATE POLICY "Authenticated users can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Only admins can update orders" ON public.orders;
CREATE POLICY "Only admins can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin());

-- ORDER ITEMS POLICIES
DROP POLICY IF EXISTS "Customers view own order items, admins view all" ON public.order_items;
CREATE POLICY "Customers view own order items, admins view all"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
      AND (orders.user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Anyone can insert order items on order placement" ON public.order_items;
DROP POLICY IF EXISTS "Authenticated users insert own order items" ON public.order_items;
CREATE POLICY "Authenticated users insert own order items"
  ON public.order_items FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND o.user_id = auth.uid()
    )
  );

-- PAYMENT RECORDS POLICIES
DROP POLICY IF EXISTS "Customers view own payment records, admins view all" ON public.payment_records;
CREATE POLICY "Customers view own payment records, admins view all"
  ON public.payment_records FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Customers can submit payment proof for their order" ON public.payment_records;
CREATE POLICY "Customers can submit payment proof for their order"
  ON public.payment_records FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can update and verify payment records" ON public.payment_records;
CREATE POLICY "Admins can update and verify payment records"
  ON public.payment_records FOR UPDATE
  USING (public.is_admin());

-- CART POLICIES
DROP POLICY IF EXISTS "Users manage own cart" ON public.carts;
CREATE POLICY "Users manage own cart"
  ON public.carts FOR ALL
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own cart items" ON public.cart_items;
CREATE POLICY "Users manage own cart items"
  ON public.cart_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.carts
      WHERE carts.id = cart_items.cart_id
      AND carts.user_id = auth.uid()
    )
  );

-- ==============================================================================
-- 11. TRIGGER: AUTOMATIC PROFILE CREATION ON SIGN-UP
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, is_admin)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE((NEW.raw_user_meta_data->>'is_admin')::boolean, FALSE)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==============================================================================
-- 12. INITIAL SEED DATA (Categories & Flagship Products)
-- ==============================================================================
INSERT INTO public.categories (id, name, description) VALUES
  ('interior', 'Interior Accessories', 'Seat covers, steering grips, ergonomic cushions, and cabin organizers'),
  ('exterior', 'Exterior Accessories', 'All-weather car covers, aerodynamic trims, door guards, and emblems'),
  ('cleaning', 'Cleaning & Detailing', 'Ceramic paint sealants, high-density microfiber kits, and foam cannons'),
  ('safety', 'Safety & Emergency', 'Smart digital tire inflators, jump starters, warning triangles, and first-aid kits'),
  ('electronics', 'Electronics & Gadgets', 'Ultra HD 4K dashcams, magnetic Qi wireless fast chargers, and smart HUD meters'),
  ('storage', 'Storage & Organization', 'Multi-compartment trunk organizers, seat-back hang bags, and console dividers'),
  ('lighting', 'Lighting', 'High-lumen LED headlight conversions, interior ambient fiber kits, and fog projectors'),
  ('car-care', 'Car Care', 'Ceramic spray wax, hydrophobic glass treatment, scratch repair, and leather balsam')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, name, category_id, price, original_price, stock, image, rating, review_count, description, features, specifications, compatible_vehicles, is_featured) VALUES
  ('prod-001', 'Executive Perforated Nappa Leather Seat Covers', 'interior', 189.99, 229.99, 14, '/images/product_seat_covers.jpg', 4.9, 42, 'Precision-tailored automotive seat covers crafted from breathable perforated Nappa leather. Engineered with built-in ergonomic lumbar support, side airbag compatibility, and quick-snap anchor straps for a snug factory-like fit.', '["Breathable perforated high-grade vegan Nappa leather", "Certified airbag release stitching seams", "Dual layer high-density memory foam padding", "Universal modular fit with anti-slip silicone backing", "Includes front pair & 60/40 split rear bench cover"]'::jsonb, '{"Material": "Perforated Nappa Synthetic Leather", "Airbag Safe": "Yes (Side Deployable Certified)", "Waterproof": "Yes", "Warranty": "2 Years Limited"}'::jsonb, '["Universal", "Toyota Corolla", "Honda Civic", "Hyundai Elantra", "Kia Sportage"]'::jsonb, true),
  ('prod-002', 'ApexShield 9H Ceramic Coating & Detailing Kit', 'cleaning', 64.50, 85.00, 28, '/images/product_ceramic_kit.jpg', 4.8, 89, 'Professional grade 9H liquid quartz nanotech formula offering 36 months of hyper-hydrophobic paint protection. Repels dirt, acid rain, bird droppings, and light micro-scratches with an intense mirror gloss finish.', '["True 9H pencil hardness ceramic silica matrix", "Hyper-hydrophobic water contact angle >115°", "UV-blocking inhibitors prevent paint fading", "Includes 50ml bottle, applicator block, and 4 micro-suede cloths"]'::jsonb, '{"Volume": "50ml", "Durability": "Up to 3 Years", "Curing Time": "24 hours"}'::jsonb, '["Universal", "All Vehicles"]'::jsonb, true),
  ('prod-003', 'VisionPro 4K Ultra-HD Dual Dashcam with Night Vision', 'electronics', 139.00, 169.99, 19, '/images/product_smart_dashcam.jpg', 4.9, 64, 'Equipped with Sony STARVIS 2 sensor recording front 4K HDR and rear 1080p. Features 5GHz Wi-Fi app sync, GPS velocity tracking, emergency G-sensor impact lock, and continuous 24-hour parking surveillance.', '["Front 4K UHD + Rear 1080p recording", "Sony STARVIS 2 night vision sensor", "Built-in 5.8GHz Wi-Fi", "Intelligent 24H parking guard"]'::jsonb, '{"Resolution": "4K UHD @ 30FPS", "Viewing Angle": "170° Wide Angle", "Connectivity": "5GHz Wi-Fi & GPS"}'::jsonb, '["Universal", "All Vehicles"]'::jsonb, true),
  ('prod-004', 'StealthFit 7-Layer All-Weather Weatherproof Car Cover', 'exterior', 79.90, 99.00, 8, '/images/hero_automotive_cockpit.jpg', 4.7, 38, 'Heavy duty 7-ply Oxford exterior with soft fleece inner lining that protects vehicle paint against hail, intense sun UV rays, snow, tree sap, and dust storms. Includes windproof wheel tie-downs and reflective safety strips.', '["Heavy-duty 210D ripstop Oxford", "Ultra-soft brushed cotton interior", "Driver door zipper access", "4-point windproof wheel buckles"]'::jsonb, '{"Material": "7-Layer Multi-Composite", "Waterproof Rating": "3000mm"}'::jsonb, '["Universal", "Honda Civic", "Toyota Corolla"]'::jsonb, false),
  ('prod-005', 'VoltStrike 2000A Jump Starter & 150PSI Digital Inflator', 'safety', 115.00, 145.00, 12, '/images/product_smart_dashcam.jpg', 4.9, 51, 'The ultimate roadside emergency tool: 2000A peak current to jump-start all gas or up to 8.0L diesel engines in seconds, paired with a high-accuracy 150PSI auto-stop digital tire inflator and 20,000mAh power bank.', '["2000A Peak Current jump starter", "150 PSI cordless tire inflator", "20,000mAh power bank with USB-C PD 45W", "400-lumen emergency strobe flashlight"]'::jsonb, '{"Battery Capacity": "20,000mAh", "Peak Current": "2000 Amps", "Max Pressure": "150 PSI"}'::jsonb, '["Universal", "All Vehicles"]'::jsonb, true)
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 13. MULTI-VENDOR MARKETPLACE EXTENSION SCHEMA
-- ==============================================================================

-- CUSTOM ENUMS
DO $$ BEGIN
  CREATE TYPE seller_status_type AS ENUM ('pending_approval', 'approved', 'suspended', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE sub_order_status_type AS ENUM ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE escrow_status_type AS ENUM ('held_escrow', 'available_for_payout', 'settled_paid', 'refunded_cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- EXTEND PROFILES
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'customer',
  ADD COLUMN IF NOT EXISTS is_seller BOOLEAN DEFAULT FALSE;

-- SELLER PROFILES & KYC TABLE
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

-- EXTEND PRODUCTS WITH SELLER REFERENCE
ALTER TABLE public.products 
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS seller_name TEXT DEFAULT 'Mesam Enterprises Direct',
  ADD COLUMN IF NOT EXISTS dispatch_city TEXT DEFAULT 'Lahore',
  ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT TRUE;

-- SELLER SUB-ORDERS (Per-vendor parcel dispatch and tracking)
CREATE TABLE IF NOT EXISTS public.seller_orders (
  id TEXT PRIMARY KEY, -- e.g. ME-8492-S1
  parent_order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  seller_store_name TEXT NOT NULL,
  dispatch_city TEXT NOT NULL,
  subtotal_amount NUMERIC(10, 2) NOT NULL CHECK (subtotal_amount >= 0),
  shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 250.00,
  commission_rate NUMERIC(4, 3) DEFAULT 0.050,
  commission_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  seller_net_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  status sub_order_status_type DEFAULT 'pending',
  courier_name TEXT,
  tracking_number TEXT,
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  escrow_release_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- EXTEND ORDER ITEMS
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS seller_name TEXT DEFAULT 'Mesam Enterprises Direct',
  ADD COLUMN IF NOT EXISTS seller_order_id TEXT REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(4, 3) DEFAULT 0.050,
  ADD COLUMN IF NOT EXISTS commission_amount NUMERIC(10, 2) DEFAULT 0.00;

-- COMMISSION & ESCROW LEDGER (7-Day Return Window Hold)
CREATE TABLE IF NOT EXISTS public.commission_ledgers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_order_id TEXT NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  seller_store_name TEXT NOT NULL,
  subtotal NUMERIC(10, 2) NOT NULL,
  commission_rate NUMERIC(4, 3) DEFAULT 0.050,
  platform_fee NUMERIC(10, 2) NOT NULL,
  seller_payout_amount NUMERIC(10, 2) NOT NULL,
  status escrow_status_type DEFAULT 'held_escrow',
  available_at TIMESTAMPTZ,
  settled_at TIMESTAMPTZ,
  payout_reference TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SELLER PAYOUT SETTLEMENTS (1Link IBFT Transfer Records)
CREATE TABLE IF NOT EXISTS public.seller_payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  seller_store_name TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  bank_name TEXT NOT NULL,
  bank_account_title TEXT NOT NULL,
  bank_iban TEXT NOT NULL,
  ibft_reference TEXT NOT NULL,
  processed_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);

-- ==============================================================================
-- 14. MULTI-VENDOR ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.seller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_ledgers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_payouts ENABLE ROW LEVEL SECURITY;

-- SELLER PROFILES POLICIES
DROP POLICY IF EXISTS "Public can view approved seller stores" ON public.seller_profiles;
CREATE POLICY "Public can view approved seller stores"
  ON public.seller_profiles FOR SELECT
  USING (status = 'approved' OR id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can register their seller profile" ON public.seller_profiles;
CREATE POLICY "Users can register their seller profile"
  ON public.seller_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Sellers can update their own profile details" ON public.seller_profiles;
CREATE POLICY "Sellers can update their own profile details"
  ON public.seller_profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin());

-- SELLER ORDERS POLICIES
DROP POLICY IF EXISTS "Sellers view own sub-orders, customers view their parent sub-orders" ON public.seller_orders;
CREATE POLICY "Sellers view own sub-orders, customers view their parent sub-orders"
  ON public.seller_orders FOR SELECT
  USING (
    seller_id = auth.uid() OR 
    public.is_admin() OR
    EXISTS (
      SELECT 1 FROM public.orders 
      WHERE orders.id = seller_orders.parent_order_id AND orders.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Sellers can update fulfillment and tracking on own sub-orders" ON public.seller_orders;
CREATE POLICY "Sellers can update fulfillment and tracking on own sub-orders"
  ON public.seller_orders FOR UPDATE
  USING (seller_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can insert seller sub-orders on order placement" ON public.seller_orders;
DROP POLICY IF EXISTS "Admins or order owners insert seller sub-orders" ON public.seller_orders;
CREATE POLICY "Admins or order owners insert seller sub-orders"
  ON public.seller_orders FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = seller_orders.parent_order_id
        AND o.user_id = auth.uid()
    )
  );

-- COMMISSION LEDGERS POLICIES
DROP POLICY IF EXISTS "Sellers view own commission ledger, admins view all" ON public.commission_ledgers;
CREATE POLICY "Sellers view own commission ledger, admins view all"
  ON public.commission_ledgers FOR SELECT
  USING (seller_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage commission ledger" ON public.commission_ledgers;
CREATE POLICY "Admins manage commission ledger"
  ON public.commission_ledgers FOR ALL
  USING (public.is_admin());

-- SELLER PAYOUTS POLICIES
DROP POLICY IF EXISTS "Sellers view their own payout receipts" ON public.seller_payouts;
CREATE POLICY "Sellers view their own payout receipts"
  ON public.seller_payouts FOR SELECT
  USING (seller_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins create and manage payout records" ON public.seller_payouts;
CREATE POLICY "Admins create and manage payout records"
  ON public.seller_payouts FOR ALL
  USING (public.is_admin());

-- ==============================================================================
-- 15. HYBRID LIVE DELIVERY TRACKING SCHEMA (OWN RIDERS + THIRD-PARTY COURIERS)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.rider_profiles (
  id TEXT PRIMARY KEY,
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone TEXT DEFAULT '',
  vehicle_type TEXT NOT NULL DEFAULT 'bike',
  vehicle_plate TEXT DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Lahore',
  is_verified BOOLEAN DEFAULT TRUE,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_order_id TEXT REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  delivery_mode TEXT NOT NULL DEFAULT 'unassigned',
  rider_id TEXT REFERENCES public.rider_profiles(id) ON DELETE SET NULL,
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'assigned',
  gps_sharing_active BOOLEAN DEFAULT FALSE,
  destination_lat DOUBLE PRECISION,
  destination_lng DOUBLE PRECISION,
  destination_label TEXT DEFAULT '',
  estimated_arrival TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rider_current_locations (
  assignment_id TEXT PRIMARY KEY REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  rider_id TEXT NOT NULL REFERENCES public.rider_profiles(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy_meters DOUBLE PRECISION,
  speed_mps DOUBLE PRECISION,
  heading_deg DOUBLE PRECISION,
  client_timestamp TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_sequence BIGINT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.delivery_status_history (
  id BIGSERIAL PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  actor_role TEXT DEFAULT 'system',
  actor_id TEXT DEFAULT '',
  note TEXT DEFAULT '',
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.courier_tracking (
  id TEXT PRIMARY KEY,
  assignment_id TEXT UNIQUE NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  provider_slug TEXT NOT NULL DEFAULT 'manual',
  courier_name TEXT NOT NULL,
  tracking_number TEXT NOT NULL,
  tracking_url TEXT DEFAULT '',
  external_status TEXT DEFAULT '',
  normalized_status TEXT DEFAULT 'assigned',
  verified_lat DOUBLE PRECISION,
  verified_lng DOUBLE PRECISION,
  coordinates_verified BOOLEAN DEFAULT FALSE,
  estimated_arrival TIMESTAMPTZ,
  last_synced_at TIMESTAMPTZ,
  raw_summary JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.courier_webhook_events (
  id TEXT PRIMARY KEY,
  provider_slug TEXT NOT NULL,
  external_event_id TEXT NOT NULL,
  tracking_number TEXT DEFAULT '',
  signature_valid BOOLEAN DEFAULT FALSE,
  payload_hash TEXT NOT NULL,
  processing_status TEXT DEFAULT 'processed',
  raw_payload JSONB DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (provider_slug, external_event_id)
);

ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_current_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courier_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courier_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Riders view own profile, admins manage all" ON public.rider_profiles;
CREATE POLICY "Riders view own profile, admins manage all"
  ON public.rider_profiles FOR ALL
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Scoped access to delivery assignments" ON public.delivery_assignments;
CREATE POLICY "Scoped access to delivery assignments"
  ON public.delivery_assignments FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.rider_profiles rp
      WHERE rp.id = delivery_assignments.rider_id AND rp.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = delivery_assignments.order_id AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins manage delivery assignments" ON public.delivery_assignments;
CREATE POLICY "Admins manage delivery assignments"
  ON public.delivery_assignments FOR ALL
  USING (public.is_admin());

DROP POLICY IF EXISTS "Assigned riders update own live GPS, customers view active order GPS" ON public.rider_current_locations;
DROP POLICY IF EXISTS "Scoped read access to active rider GPS" ON public.rider_current_locations;
DROP POLICY IF EXISTS "Assigned riders write own GPS" ON public.rider_current_locations;
DROP POLICY IF EXISTS "Assigned riders modify own GPS" ON public.rider_current_locations;

CREATE POLICY "Scoped read access to active rider GPS"
  ON public.rider_current_locations FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.rider_profiles rp
      WHERE rp.id = rider_current_locations.rider_id AND rp.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE da.id = rider_current_locations.assignment_id
      AND o.user_id = auth.uid()
      AND da.gps_sharing_active = TRUE
    )
  );

CREATE POLICY "Assigned riders write own GPS"
  ON public.rider_current_locations FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.rider_profiles rp
      JOIN public.delivery_assignments da ON da.rider_id = rp.id
      WHERE da.id = rider_current_locations.assignment_id
      AND rp.id = rider_current_locations.rider_id
      AND rp.user_id = auth.uid()
      AND rp.is_verified = TRUE
    )
  );

CREATE POLICY "Assigned riders modify own GPS"
  ON public.rider_current_locations FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.rider_profiles rp
      JOIN public.delivery_assignments da ON da.rider_id = rp.id
      WHERE da.id = rider_current_locations.assignment_id
      AND rp.id = rider_current_locations.rider_id
      AND rp.user_id = auth.uid()
      AND rp.is_verified = TRUE
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.rider_profiles rp
      JOIN public.delivery_assignments da ON da.rider_id = rp.id
      WHERE da.id = rider_current_locations.assignment_id
      AND rp.id = rider_current_locations.rider_id
      AND rp.user_id = auth.uid()
      AND rp.is_verified = TRUE
    )
  );

DROP POLICY IF EXISTS "Scoped read delivery status history" ON public.delivery_status_history;
CREATE POLICY "Scoped read delivery status history"
  ON public.delivery_status_history FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE da.id = delivery_status_history.assignment_id
      AND o.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.rider_profiles rp ON rp.id = da.rider_id
      WHERE da.id = delivery_status_history.assignment_id
      AND rp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Scoped courier tracking read" ON public.courier_tracking;
CREATE POLICY "Scoped courier tracking read"
  ON public.courier_tracking FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE da.id = courier_tracking.assignment_id AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins view courier webhook events" ON public.courier_webhook_events;
CREATE POLICY "Admins view courier webhook events"
  ON public.courier_webhook_events FOR SELECT
  USING (public.is_admin());

