-- Schema inicial: Churros da Praça (Sistema de Fidelidade via QR Code)

CREATE TABLE IF NOT EXISTS program_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'Churros da Praça',
  subtitle TEXT NOT NULL DEFAULT 'Clube de Fidelidade',
  modal_headline TEXT NOT NULL DEFAULT 'Receba seu número de fidelidade na hora',
  modal_cta_text TEXT NOT NULL DEFAULT 'Gerar meu número agora',
  counter_tagline TEXT NOT NULL DEFAULT 'Informe seu número no balcão a cada pedido.',
  points_required INTEGER NOT NULL DEFAULT 10 CHECK (points_required BETWEEN 1 AND 500),
  reward_title TEXT NOT NULL DEFAULT '1 Churros Gourmet Grátis',
  reward_description TEXT NOT NULL DEFAULT 'Válido para qualquer sabor tradicional ou especial no balcão.',
  welcome_points INTEGER NOT NULL DEFAULT 1 CHECK (welcome_points BETWEEN 0 AND 50),
  points_per_purchase INTEGER NOT NULL DEFAULT 1 CHECK (points_per_purchase BETWEEN 1 AND 50),
  reais_per_point_cents INTEGER NOT NULL DEFAULT 1000 CHECK (reais_per_point_cents BETWEEN 100 AND 100000),
  max_points_per_tx INTEGER NOT NULL DEFAULT 50 CHECK (max_points_per_tx BETWEEN 1 AND 500),
  allow_public_registration INTEGER NOT NULL DEFAULT 1 CHECK (allow_public_registration IN (0, 1)),
  accent_theme TEXT NOT NULL DEFAULT 'burnt-amber',
  hero_image_key TEXT NOT NULL DEFAULT 'defaults/churros-hero.webp',
  logo_image_key TEXT NOT NULL DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#B45309',
  surface_dark_color TEXT NOT NULL DEFAULT '#24160E',
  qr_steps_text TEXT NOT NULL DEFAULT '1. Escaneie   2. Receba seu número   3. Acumule no balcão',
  qr_poster_footer TEXT NOT NULL DEFAULT 'Apresente seu número no balcão a cada compra.',
  dpo_email TEXT NOT NULL DEFAULT 'privacidade@churrosdapraca.com.br',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO program_settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  loyalty_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone_e164 TEXT NOT NULL,
  phone_hash TEXT NOT NULL UNIQUE,
  birth_day_month TEXT,
  points_balance INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  lifetime_points INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_points >= 0),
  total_redemptions INTEGER NOT NULL DEFAULT 0 CHECK (total_redemptions >= 0),
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'anonymized', 'blocked')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customers_loyalty_code ON customers(loyalty_code);
CREATE INDEX IF NOT EXISTS idx_customers_phone_hash ON customers(phone_hash);
CREATE INDEX IF NOT EXISTS idx_customers_created_at ON customers(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customers_points_balance ON customers(points_balance DESC);

CREATE TABLE IF NOT EXISTS point_ledger (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  delta_points INTEGER NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  purchase_cents INTEGER CHECK (purchase_cents IS NULL OR purchase_cents >= 0),
  kind TEXT NOT NULL CHECK (kind IN ('welcome', 'earn', 'redeem', 'adjust')),
  note TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_point_ledger_customer_created ON point_ledger(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS redemptions (
  id TEXT PRIMARY KEY,
  receipt_code TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  points_spent INTEGER NOT NULL CHECK (points_spent > 0),
  reward_title_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_redemptions_customer_created ON redemptions(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  actor_scope TEXT NOT NULL,
  idem_key TEXT NOT NULL,
  request_path TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'RESOLVED')),
  response_status INTEGER,
  response_body TEXT,
  locked_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (actor_scope, idem_key)
);

CREATE INDEX IF NOT EXISTS idx_idempotency_expires_at ON idempotency_keys(expires_at);

CREATE TABLE IF NOT EXISTS consent_logs (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  policy_version TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  consented_at_utc TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_consent_logs_customer ON consent_logs(customer_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  target_ref TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
