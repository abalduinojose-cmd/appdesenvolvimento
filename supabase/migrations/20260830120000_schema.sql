-- Schema do painel de metas.
-- Toda tabela é por usuário e a segurança mora na RLS, não no código do app.

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------ enums

create type public.area_kind as enum ('personal', 'professional');
create type public.goal_type as enum ('binary', 'numeric', 'milestone');
create type public.goal_direction as enum ('increase', 'decrease');
create type public.goal_status as enum ('active', 'done', 'paused', 'archived');
create type public.habit_tracking as enum ('boolean', 'quantity');
create type public.habit_period as enum ('day', 'week', 'month');
create type public.finance_kind as enum ('income', 'expense');

-- --------------------------------------------------------------- profiles

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  timezone text not null default 'America/Sao_Paulo',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ areas

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind public.area_kind not null,
  color text not null default '#8b86a8' check (color ~ '^#[0-9a-fA-F]{6}$'),
  sort_order integer not null default 1
);

create index areas_do_usuario on public.areas (user_id, sort_order);

-- ------------------------------------------------------------------ goals

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  area_id uuid not null references public.areas (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  type public.goal_type not null default 'numeric',
  target_value numeric,
  unit text,
  direction public.goal_direction not null default 'increase',
  start_date date not null default current_date,
  due_date date,
  status public.goal_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prazo_depois_do_inicio check (due_date is null or due_date >= start_date)
);

create index metas_por_status on public.goals (user_id, status);
create index metas_por_area on public.goals (area_id);

-- ----------------------------------------------------------------- habits

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  area_id uuid not null references public.areas (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  tracking public.habit_tracking not null default 'quantity',
  unit text,
  -- janela em que o alvo é cobrado
  period public.habit_period not null default 'day',
  -- alvo dentro da janela
  target numeric not null check (target > 0),
  -- 0 = domingo ... 6 = sábado. Só faz sentido quando period = 'day'.
  weekdays smallint[],
  active boolean not null default true,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  constraint dias_so_na_janela_diaria check (weekdays is null or period = 'day'),
  constraint dias_validos check (
    weekdays is null
    or (select bool_and(dia between 0 and 6) from unnest(weekdays) as dia)
  )
);

create index habitos_do_usuario on public.habits (user_id, active, sort_order);
create index habitos_por_area on public.habits (area_id);

-- ---------------------------------------------------------- daily_entries

create table public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- date puro: o dia é resolvido no fuso do usuário antes de chegar aqui
  entry_date date not null,
  mood smallint check (mood between 1 and 5),
  energy smallint check (energy between 1 and 5),
  day_score smallint check (day_score between 1 and 10),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create index dias_do_usuario on public.daily_entries (user_id, entry_date desc);

-- ------------------------------------------------------------- habit_logs

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.daily_entries (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  -- usado quando tracking = 'boolean'
  done boolean,
  -- usado quando tracking = 'quantity'
  amount numeric check (amount is null or amount >= 0),
  unique (entry_id, habit_id)
);

create index registros_por_entrada on public.habit_logs (entry_id);
create index registros_por_habito on public.habit_logs (habit_id);

-- ----------------------------------------------------- finance_categories

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind public.finance_kind not null,
  color text not null default '#8b86a8' check (color ~ '^#[0-9a-fA-F]{6}$'),
  sort_order integer not null default 1
);

create index categorias_do_usuario on public.finance_categories (user_id, kind, sort_order);

-- -------------------------------------------------------- finance_entries

create table public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  kind public.finance_kind not null,
  -- dinheiro em numeric, nunca em ponto flutuante
  amount numeric(12, 2) not null check (amount > 0),
  category_id uuid not null references public.finance_categories (id) on delete restrict,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lancamentos_do_usuario on public.finance_entries (user_id, entry_date desc);
create index lancamentos_por_categoria on public.finance_entries (category_id);

-- ------------------------------------------------------------ metric_logs

create table public.metric_logs (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.daily_entries (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  value numeric not null,
  unique (entry_id, goal_id)
);

create index metricas_por_entrada on public.metric_logs (entry_id);

-- --------------------------------------------------------------- triggers

create or replace function public.tocar_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger goals_updated_at
  before update on public.goals
  for each row execute function public.tocar_updated_at();

create trigger daily_entries_updated_at
  before update on public.daily_entries
  for each row execute function public.tocar_updated_at();

create trigger finance_entries_updated_at
  before update on public.finance_entries
  for each row execute function public.tocar_updated_at();

-- Cria o profile no momento em que o usuário nasce no auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
