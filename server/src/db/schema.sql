-- End-to-End Frequent Flyer Portal - PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Staff Accounts
CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_code VARCHAR(24) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(16) NOT NULL CHECK (role IN ('admin', 'staff')),
  department VARCHAR(80) NOT NULL DEFAULT 'Ground Operations',
  post VARCHAR(80) NOT NULL DEFAULT 'Terminal Operations Agent',
  shift VARCHAR(40) NOT NULL DEFAULT 'Morning (06:00-14:00)',
  monthly_salary INTEGER NOT NULL DEFAULT 0 CHECK (monthly_salary >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe idempotent column migrations for existing databases
ALTER TABLE staff ADD COLUMN IF NOT EXISTS post VARCHAR(80) NOT NULL DEFAULT 'Terminal Operations Agent';
ALTER TABLE staff ADD COLUMN IF NOT EXISTS shift VARCHAR(40) NOT NULL DEFAULT 'Morning (06:00-14:00)';
ALTER TABLE staff ADD COLUMN IF NOT EXISTS monthly_salary INTEGER NOT NULL DEFAULT 0;

-- 2. Frequent Flyer Members
CREATE TABLE IF NOT EXISTS members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ff_number VARCHAR(20) UNIQUE NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(40) NOT NULL,
  passport VARCHAR(40) NOT NULL,
  home_airport VARCHAR(4) NOT NULL,
  tier VARCHAR(32) NOT NULL DEFAULT 'Silver' CHECK (tier IN ('Silver', 'Gold', 'Platinum', 'Executive Diamond')),
  tier_points INTEGER NOT NULL DEFAULT 0 CHECK (tier_points >= 0),
  tier_points_to_next INTEGER NOT NULL DEFAULT 25000 CHECK (tier_points_to_next >= 0),
  available_miles INTEGER NOT NULL DEFAULT 0 CHECK (available_miles >= 0),
  total_earned_miles INTEGER NOT NULL DEFAULT 0 CHECK (total_earned_miles >= 0),
  total_redeemed_miles INTEGER NOT NULL DEFAULT 0 CHECK (total_redeemed_miles >= 0),
  lifetime_miles INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_miles >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Flagged', 'Suspended')),
  joined_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '2 years')::date,
  created_by UUID REFERENCES staff(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Flights Ledger
CREATE TABLE IF NOT EXISTS flights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  flight_number VARCHAR(20) NOT NULL,
  origin VARCHAR(4) NOT NULL,
  destination VARCHAR(4) NOT NULL,
  flight_date DATE NOT NULL,
  cabin_class VARCHAR(24) NOT NULL CHECK (cabin_class IN ('Economy', 'Premium Economy', 'Business', 'First')),
  miles_earned INTEGER NOT NULL CHECK (miles_earned > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Credited' CHECK (status IN ('Credited', 'Pending', 'Flagged')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (member_id, flight_number, flight_date)
);

-- 4. Miles Transactions Ledger
CREATE TABLE IF NOT EXISTS miles_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code VARCHAR(36) UNIQUE NOT NULL,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  transaction_type VARCHAR(24) NOT NULL CHECK (transaction_type IN ('EARN', 'CLAIM', 'REDEEM', 'WELCOME_BONUS', 'ADJUSTMENT')),
  miles_delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  reference_id VARCHAR(80),
  description TEXT NOT NULL,
  processed_by UUID REFERENCES staff(id) ON DELETE SET NULL,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Rewards Catalog
CREATE TABLE IF NOT EXISTS rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) UNIQUE NOT NULL,
  title VARCHAR(120) NOT NULL,
  category VARCHAR(32) NOT NULL CHECK (category IN ('Upgrade', 'Lounge Pass', 'Excess Baggage')),
  description TEXT NOT NULL,
  miles_cost INTEGER NOT NULL CHECK (miles_cost > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Redemption Requests
CREATE TABLE IF NOT EXISTS redemption_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code VARCHAR(36) UNIQUE NOT NULL,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES rewards(id) ON DELETE RESTRICT,
  reward_title VARCHAR(120) NOT NULL,
  category VARCHAR(32) NOT NULL,
  miles_deducted INTEGER NOT NULL CHECK (miles_deducted > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Approved' CHECK (status IN ('Pending', 'Approved', 'Completed', 'Cancelled')),
  notes TEXT,
  processed_by UUID REFERENCES staff(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Missing Miles Claims
CREATE TABLE IF NOT EXISTS miles_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_code VARCHAR(36) UNIQUE NOT NULL,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  flight_number VARCHAR(20) NOT NULL,
  origin VARCHAR(4) NOT NULL,
  destination VARCHAR(4) NOT NULL,
  flight_date DATE NOT NULL,
  cabin_class VARCHAR(24) NOT NULL CHECK (cabin_class IN ('Economy', 'Premium Economy', 'Business', 'First')),
  miles_requested INTEGER NOT NULL CHECK (miles_requested > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  notes TEXT,
  submitted_by UUID REFERENCES staff(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES staff(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate Pending or Approved claims for the same member, flight, and date
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_claim_per_flight
  ON miles_claims (member_id, flight_number, flight_date)
  WHERE status IN ('Pending', 'Approved');

-- Portal Operational Settings (e.g., custom domain config)
CREATE TABLE IF NOT EXISTS portal_settings (
  setting_key VARCHAR(64) PRIMARY KEY,
  setting_value JSONB NOT NULL,
  updated_by UUID REFERENCES staff(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_members_ff_number ON members (ff_number);
CREATE INDEX IF NOT EXISTS idx_members_status_tier ON members (status, tier);
CREATE INDEX IF NOT EXISTS idx_flights_member_date ON flights (member_id, flight_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_member_date ON miles_transactions (member_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type_date ON miles_transactions (transaction_type, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_redemptions_member_date ON redemption_requests (member_id, redeemed_at DESC);
CREATE INDEX IF NOT EXISTS idx_claims_status_created ON miles_claims (status, created_at DESC);
