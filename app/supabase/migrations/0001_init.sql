-- PC Optimum Fridge — initial schema (PRD.md §7)
-- NOT executed anywhere by this build (no Supabase project exists yet). Written to match
-- the local-first IndexedDB mirror in app/src/data/types.ts and app/src/lib/db.ts, so a
-- future Supabase sync (app/src/lib/sync.ts) can target this schema directly.

create extension if not exists "pgcrypto"; -- gen_random_uuid()

create type cook_time_preference as enum ('dinner_only', 'lunch_and_dinner');
create type inventory_status as enum ('active', 'cooked', 'frozen', 'discarded');
create type plan_status as enum ('suggested', 'locked', 'rejected', 'completed');
create type points_event_type as enum ('check_in', 'streak_bonus', 'checkout');

create table users (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  cook_time_preference cook_time_preference not null default 'dinner_only',
  points_total integer not null default 0,
  streak_count integer not null default 0,
  -- Default $22.00 CAD cost of a comparable takeout/delivery meal, used by the savings
  -- recap's "saved vs takeout" figure (approved addition, Nov 27 2026).
  takeout_cost_per_meal numeric(6, 2) not null default 22.00,
  ask_fridge_update boolean not null default true,
  created_at timestamptz not null default now()
);

create table shelf_life_reference (
  sku_id text primary key,
  item_name text not null,
  category text not null,
  min_shelf_life_days integer not null,
  max_shelf_life_days integer not null,
  is_tired_night_kit_item boolean not null default false
);

create table purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  purchased_at timestamptz not null,
  store_banner text not null,
  total_amount numeric(8, 2) not null
);

create table purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases (id) on delete cascade,
  sku_id text not null, -- no shelf_life_reference FK: non-food items have no shelf life
  item_name text not null,
  category text not null,
  unit_price numeric(7, 2) not null,
  is_no_name boolean not null default false,
  quantity integer not null default 1,
  food boolean not null default true
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  time_minutes integer not null,
  step_count integer not null,
  is_tired_night boolean not null default false,
  instructions jsonb not null default '[]'::jsonb
);

create table recipe_ingredients (
  recipe_id uuid not null references recipes (id) on delete cascade,
  sku_id text not null references shelf_life_reference (sku_id),
  item_name text not null,
  quantity_needed numeric(6, 2) not null default 1,
  primary key (recipe_id, sku_id)
);

create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  purchase_item_id uuid references purchase_items (id) on delete cascade, -- null: snapped or added manually
  item_name text not null,
  category text not null,
  sku_id text not null references shelf_life_reference (sku_id),
  is_no_name boolean not null default false,
  logged_at timestamptz not null default now(),
  -- timestamptz, not date: app/src/data/types.ts and app/src/logic/spoilage.ts always treat
  -- these as full ISO timestamps (not calendar dates), and a `date` column casts by UTC
  -- calendar day, which silently shifts a Toronto-local late-evening instant onto the next
  -- day (review finding #7; see app/src/logic/dateMath.test.ts for the round-trip proof).
  est_use_by_min timestamptz not null,
  est_use_by_max timestamptz not null,
  manual_override boolean not null default false,
  manual_override_value timestamptz,
  status inventory_status not null default 'active',
  unit_price numeric(7, 2) not null,
  quantity integer not null default 1
);

create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  plan_date date not null,
  recipe_id uuid not null references recipes (id),
  status plan_status not null default 'suggested',
  created_at timestamptz not null default now()
);

create table check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  plan_id uuid references plans (id),
  recipe_id uuid not null references recipes (id),
  checked_in_at timestamptz not null default now(),
  points_awarded integer not null,
  streak_at_time integer not null
);

create table points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  event_type points_event_type not null,
  points integer not null,
  occurred_at timestamptz not null default now()
);

create table shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  item_name text not null,
  sku_id text not null references shelf_life_reference (sku_id),
  last_purchase_finish_rate numeric(4, 3),
  flag_didnt_finish_last_time boolean not null default false,
  suggested_recipe_id uuid references recipes (id),
  created_at timestamptz not null default now()
);

create table purchase_history_outcomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  sku_id text not null references shelf_life_reference (sku_id),
  purchase_item_id uuid not null references purchase_items (id) on delete cascade,
  finished boolean not null,
  observed_at timestamptz not null default now()
);

create index purchases_user_purchased_at_idx on purchases (user_id, purchased_at);
create index purchase_items_purchase_idx on purchase_items (purchase_id);
create index inventory_items_user_status_use_by_idx on inventory_items (user_id, status, est_use_by_min);
create index plans_user_plan_date_idx on plans (user_id, plan_date);
create index check_ins_user_checked_in_at_idx on check_ins (user_id, checked_in_at);
create index purchase_history_outcomes_user_sku_idx on purchase_history_outcomes (user_id, sku_id);
