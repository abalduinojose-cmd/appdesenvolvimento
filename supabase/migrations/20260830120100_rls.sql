-- Row Level Security em todas as tabelas.
-- A segurança mora aqui: mesmo que o código do app erre, o banco não entrega
-- linha de outro usuário.
--
-- `(select auth.uid())` em vez de `auth.uid()` de propósito: assim o Postgres
-- avalia a função uma vez por consulta em vez de uma vez por linha.

alter table public.profiles enable row level security;
alter table public.areas enable row level security;
alter table public.goals enable row level security;
alter table public.habits enable row level security;
alter table public.daily_entries enable row level security;
alter table public.habit_logs enable row level security;
alter table public.finance_categories enable row level security;
alter table public.finance_entries enable row level security;
alter table public.metric_logs enable row level security;

-- --------------------------------------------------------------- profiles

create policy "perfil proprio para ler"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "perfil proprio para atualizar"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- --------------------------------------------- tabelas com user_id direto

create policy "areas do dono"
  on public.areas for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "metas do dono"
  on public.goals for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habitos do dono"
  on public.habits for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dias do dono"
  on public.daily_entries for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "categorias do dono"
  on public.finance_categories for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "lancamentos do dono"
  on public.finance_entries for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ------------------------------------------------- tabelas filhas do dia
--
-- habit_logs e metric_logs não têm user_id no schema: o dono vem pela
-- entrada do dia. Custa um lookup por chave primária, que é barato, e evita
-- guardar o mesmo dado em dois lugares.

create policy "registros do dono da entrada"
  on public.habit_logs for all
  to authenticated
  using (
    exists (
      select 1 from public.daily_entries d
      where d.id = habit_logs.entry_id and d.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.daily_entries d
      where d.id = habit_logs.entry_id and d.user_id = (select auth.uid())
    )
  );

create policy "metricas do dono da entrada"
  on public.metric_logs for all
  to authenticated
  using (
    exists (
      select 1 from public.daily_entries d
      where d.id = metric_logs.entry_id and d.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.daily_entries d
      where d.id = metric_logs.entry_id and d.user_id = (select auth.uid())
    )
  );
