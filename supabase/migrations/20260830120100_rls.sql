-- Acesso ao banco.
--
-- ATENÇÃO, e isto é deliberado: o app roda **sem login**, por decisão do dono.
-- Não existe auth.uid() para comparar, então as políticas liberam a role
-- `anon` inteira. Quem tiver a chave anônima e a URL do projeto lê e escreve
-- tudo.
--
-- Duas coisas seguram isso na prática:
--   1. a chave não é publicada no navegador. O app lê SUPABASE_ANON_KEY, sem
--      o prefixo NEXT_PUBLIC_, então ela fica só no servidor;
--   2. todo acesso a dado de negócio acontece em Server Component ou server
--      action, nunca no cliente.
--
-- A RLS fica ligada mesmo assim: o dia em que houver login, é só trocar o
-- `using (true)` por `(select auth.uid()) = user_id` e nada mais muda.

alter table public.profiles enable row level security;
alter table public.areas enable row level security;
alter table public.goals enable row level security;
alter table public.habits enable row level security;
alter table public.daily_entries enable row level security;
alter table public.habit_logs enable row level security;
alter table public.finance_categories enable row level security;
alter table public.finance_entries enable row level security;
alter table public.metric_logs enable row level security;

create policy "acesso do dono" on public.profiles
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.areas
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.goals
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.habits
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.daily_entries
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.habit_logs
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.finance_categories
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.finance_entries
  for all to anon, authenticated using (true) with check (true);

create policy "acesso do dono" on public.metric_logs
  for all to anon, authenticated using (true) with check (true);
