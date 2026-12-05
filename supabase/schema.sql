-- ============================================================
-- Keisann ERP - Supabase Schema
-- Generated: 2026
-- PostgreSQL 15+ compatible
-- ============================================================

-- ============================================
-- EXTENSIONS
-- ============================================
create extension if not exists "uuid-ossp";

-- ============================================
-- REFERENCED TABLE TYPES
-- ============================================

-- Product Type enum
create type product_type as enum (
  'accessory',
  'case',
  'screen_protector',
  'charger',
  'cable',
  'cleaner',
  'other'
);

-- Inventory Movement Type enum
create type inventory_movement_type as enum (
  'purchase_in',
  'sale_out',
  'adjustment_in',
  'adjustment_out',
  'return_in',
  'return_out'
);

-- Purchase Order Status enum
create type purchase_order_status as enum (
  'draft',
  'pending',
  'received',
  'cancelled'
);

-- Sale Order Status enum
create type sale_order_status as enum (
  'pending_delivery',
  'delivered_pending_payment',
  'completed',
  'paid'
);

-- Payment Method enum
create type payment_method as enum (
  'nequi',
  'bancolombia',
  'cash',
  'cash_on_delivery'
);

-- Shipping Type enum
create type shipping_type as enum (
  'customer_paid',
  'keisann_paid'
);

-- Expense Type enum
create type expense_type as enum (
  'advertising',
  'shipping',
  'transport',
  'other'
);

-- Financial Transaction Type enum
create type financial_transaction_type as enum (
  'sale',
  'purchase',
  'expense',
  'payment',
  'adjustment'
);

-- Tenant ID (simple enum for multi-tenant support)
create type tenant_id as enum ('default');

-- ============================================
-- TABLES
-- ============================================

-- Users table (for tenant, owner, etc.)
create table users (
  id uuid primary key default uuid_generate_v4(),
  email text unique,
  name text,
  role text default 'owner',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Products table
create table products (
  id uuid primary key default uuid_generate_v4(),
  sku text not null unique,
  name text not null,
  type product_type not null,
  unit_price bigint not null check (unit_price >= 0), -- COP (integer, no decimals)
  cost_per_unit bigint not null check (cost_per_unit >= 0), -- COP
  wac_cost_per_unit bigint not null default 0, -- Weighted Average Cost in COP
  barcode text,
  description text,
  is_active boolean default true,
  tenant_id tenant_id not null default 'default',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Inventory Balances table (denormalized for fast reads)
create table inventory_balances (
  product_id uuid primary key references products(id) on delete cascade,
  quantity bigint not null default 0,
  wac_cost_per_unit bigint not null default 0, -- Weighted Average Cost in COP
  total_value bigint not null default 0, -- Calculated: quantity * wac_cost_per_unit
  last_movement_at timestamp with time zone default now()
);

-- Inventory Movements table (detailed transaction log)
create table inventory_movements (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references products(id) on delete cascade,
  type inventory_movement_type not null,
  quantity bigint not null check (quantity != 0), -- Absolute quantity (signed based on type)
  cost_per_unit bigint not null check (cost_per_unit >= 0), -- COP per unit
  total_cost bigint not null check (total_cost >= 0), -- COP total
  wac_before bigint, -- WAC before this movement
  wac_after bigint, -- WAC after this movement
  reference_id uuid, -- Reference to related order (purchase or sale)
  reference_type text, -- 'purchase_order', 'sale_order', 'adjustment', 'return'
  user_id uuid references users(id),
  tenant_id tenant_id not null default 'default',
  created_at timestamp with time zone default now()
);

-- Purchase Orders table
create table purchase_orders (
  id uuid primary key default uuid_generate_v4(),
  supplier_id text not null default '1',
  status purchase_order_status not null default 'draft',
  subtotal bigint not null default 0, -- COP
  tax_amount bigint not null default 0, -- COP
  total_amount bigint not null default 0, -- COP
  received_date timestamp with time zone,
  user_id uuid references users(id),
  tenant_id tenant_id not null default 'default',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Purchase Order Items (subsidary table)
create table purchase_order_items (
  id uuid primary key default uuid_generate_v4(),
  purchase_order_id uuid not null references purchase_orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity bigint not null check (quantity > 0),
  unit_cost bigint not null check (unit_cost >= 0), -- COP
  total_price bigint not null check (total_price >= 0), -- COP
  received_quantity bigint not null default 0,
  created_at timestamp with time zone default now()
);

-- Sale Orders table
create table sale_orders (
  id uuid primary key default uuid_generate_v4(),
  date date not null,
  customer_name text not null,
  customer_id uuid,
  subtotal bigint not null default 0, -- COP
  tax_amount bigint not null default 0, -- COP
  total_amount bigint not null default 0, -- COP
  payment_amount bigint not null default 0, -- COP (partial payments)
  shipping_cost bigint not null default 0, -- COP
  shipping_type shipping_type not null default 'customer_paid',
  payment_method payment_method not null default 'cash',
  status sale_order_status not null default 'pending_delivery',
  net_profit bigint not null default 0, -- COP
  user_id uuid references users(id),
  tenant_id tenant_id not null default 'default',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Sale Order Items (subsidary table)
create table sale_order_items (
  id uuid primary key default uuid_generate_v4(),
  sale_order_id uuid not null references sale_orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity bigint not null check (quantity > 0),
  unit_price bigint not null check (unit_price >= 0), -- COP
  total_price bigint not null check (total_price >= 0), -- COP
  packaging_cost bigint not null default 0, -- COP per unit
  created_at timestamp with time zone default now()
);

-- Expenses table
create table expenses (
  id uuid primary key default uuid_generate_v4(),
  type expense_type not null,
  amount bigint not null check (amount >= 0), -- COP
  description text not null,
  user_id uuid references users(id),
  tenant_id tenant_id not null default 'default',
  created_at timestamp with time zone default now()
);

-- Financial Transactions table (general ledger)
create table financial_transactions (
  id uuid primary key default uuid_generate_v4(),
  type financial_transaction_type not null,
  amount bigint not null check (amount >= 0), -- COP (absolute value)
  related_id uuid, -- Can reference sale_order, purchase_order, expense, etc.
  related_type text, -- 'sale', 'purchase', 'expense', 'payment', 'adjustment'
  description text,
  user_id uuid references users(id),
  tenant_id tenant_id not null default 'default',
  created_at timestamp with time zone default now()
);

-- Initial Capital (for ROI tracking)
create table app_settings (
  id text primary key default 'default',
  initial_capital bigint not null default 0, -- COP
  updated_at timestamp with time zone default now()
);

-- ============================================
-- INDEXES
-- ============================================

-- Products indexes
create index idx_products_type on products(type);
create index idx_products_sku on products(sku);
create index idx_products_is_active on products(is_active);
create index idx_products_name on products using gin(to_tsvector('spanish', name));

-- Inventory Movements indexes
create index idx_inventory_movements_product on inventory_movements(product_id);
create index idx_inventory_movements_type on inventory_movements(type);
create index idx_inventory_movements_date on inventory_movements(created_at);
create index idx_inventory_movements_reference on inventory_movements(reference_id, reference_type);

-- Purchase Orders indexes
create index idx_purchase_orders_status on purchase_orders(status);
create index idx_purchase_orders_supplier on purchase_orders(supplier_id);
create index idx_purchase_orders_date on purchase_orders(created_at);
create index idx_purchase_order_items_order on purchase_order_items(purchase_order_id);
create index idx_purchase_order_items_product on purchase_order_items(product_id);

-- Sale Orders indexes
create index idx_sale_orders_status on sale_orders(status);
create index idx_sale_orders_payment_method on sale_orders(payment_method);
create index idx_sale_orders_date on sale_orders(date);
create index idx_sale_orders_customer on sale_orders(customer_name);
create index idx_sale_order_items_order on sale_order_items(sale_order_id);
create index idx_sale_order_items_product on sale_order_items(product_id);

-- Expenses indexes
create index idx_expenses_type on expenses(type);
create index idx_expenses_date on expenses(created_at);

-- Financial Transactions indexes
create index idx_financial_transactions_type on financial_transactions(type);
create index idx_financial_transactions_date on financial_transactions(created_at);
create index idx_financial_transactions_related on financial_transactions(related_id, related_type);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- Open policies for development/testing (no authentication required)
-- ============================================

-- Enable RLS on all tables
alter table users enable row level security;
alter table products enable row level security;
alter table inventory_balances enable row level security;
alter table inventory_movements enable row level security;
alter table purchase_orders enable row level security;
alter table purchase_order_items enable row level security;
alter table sale_orders enable row level security;
alter table sale_order_items enable row level security;
alter table expenses enable row level security;
alter table financial_transactions enable row level security;
alter table app_settings enable row level security;

-- Open policies (all operations allowed for all users)
-- In production, replace with proper authentication policies

create policy "users_open_all" on users
  for all using (true);

create policy "products_open_all" on products
  for all using (true);

create policy "inventory_balances_open_all" on inventory_balances
  for all using (true);

create policy "inventory_movements_open_all" on inventory_movements
  for all using (true);

create policy "purchase_orders_open_all" on purchase_orders
  for all using (true);

create policy "purchase_order_items_open_all" on purchase_order_items
  for all using (true);

create policy "sale_orders_open_all" on sale_orders
  for all using (true);

create policy "sale_order_items_open_all" on sale_order_items
  for all using (true);

create policy "expenses_open_all" on expenses
  for all using (true);

create policy "financial_transactions_open_all" on financial_transactions
  for all using (true);

create policy "app_settings_open_all" on app_settings
  for all using (true);

-- ============================================
-- TRIGGERS FOR AUTOMATION
-- ============================================

-- Function to update timestamps
create or replace function update_timestamp()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers for updated_at columns
create trigger update_products_timestamp before update on products
  for each row execute function update_timestamp();

create trigger update_purchase_orders_timestamp before update on purchase_orders
  for each row execute function update_timestamp();

create trigger update_sale_orders_timestamp before update on sale_orders
  for each row execute function update_timestamp();

-- ============================================
-- INITIAL DATA
-- ============================================

-- Insert default initial capital (245,000 COP)
insert into app_settings (id, initial_capital) 
values ('default', 245000)
on conflict (id) do update set initial_capital = excluded.initial_capital;