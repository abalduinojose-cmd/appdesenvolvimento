-- Funções e views de leitura.
--
-- Tudo aqui roda como o usuário que chamou (security invoker), então a RLS
-- continua valendo. As views declaram security_invoker explicitamente: sem
-- isso uma view roda com os direitos do dono e passa por cima da RLS.

-- Qual janela um dia pertence. A semana do Postgres começa na segunda, que é
-- exatamente a regra do app.
create or replace function public.periodo_de(
  p_period public.habit_period,
  p_data date
)
returns date
language sql
immutable
set search_path = ''
as $$
  select case p_period
    when 'day' then p_data
    when 'week' then (date_trunc('week', p_data))::date
    else (date_trunc('month', p_data))::date
  end;
$$;

-- ------------------------------------------------- progresso da janela atual

create or replace function public.habit_period_progress(
  p_ref_date date default current_date,
  p_user_id uuid default auth.uid()
)
returns table (
  habit_id uuid,
  title text,
  period public.habit_period,
  target numeric,
  window_start date,
  window_end date,
  achieved numeric,
  ratio numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  with janelas as (
    select
      h.id,
      h.title,
      h.period,
      h.target,
      h.tracking,
      public.periodo_de(h.period, p_ref_date) as inicio,
      case h.period
        when 'day' then p_ref_date
        when 'week' then (public.periodo_de('week', p_ref_date) + 6)
        else (public.periodo_de('month', p_ref_date) + interval '1 month - 1 day')::date
      end as fim
    from public.habits h
    where h.user_id = p_user_id and h.active
  )
  select
    j.id,
    j.title,
    j.period,
    j.target,
    j.inicio,
    j.fim,
    coalesce(r.total, 0),
    case when j.target > 0 then coalesce(r.total, 0) / j.target else 0 end
  from janelas j
  left join lateral (
    select sum(
      case
        when j.tracking = 'boolean' then (case when l.done then 1 else 0 end)
        else coalesce(l.amount, 0)
      end
    ) as total
    from public.habit_logs l
    join public.daily_entries d on d.id = l.entry_id
    where l.habit_id = j.id
      and d.user_id = p_user_id
      and d.entry_date between j.inicio and j.fim
  ) r on true
  order by j.title;
$$;

-- ------------------------------------------------------------- sequências
--
-- Ciente da janela: period='day' conta dias consecutivos e respeita weekdays;
-- period='week' conta semanas em que o alvo foi atingido, então um dia sem
-- corrida não zera nada. O período corrente ainda em andamento nunca quebra a
-- sequência.

create or replace function public.habit_streaks(
  p_ref_date date default current_date,
  p_user_id uuid default auth.uid()
)
returns table (
  habit_id uuid,
  title text,
  unit text,
  current_streak integer,
  best_streak integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with base as (
    select
      h.id,
      h.title,
      h.period,
      h.target,
      h.tracking,
      h.weekdays,
      -- dois anos é o teto: além disso a sequência já não interessa
      greatest(
        coalesce(
          (select min(d.entry_date) from public.daily_entries d where d.user_id = h.user_id),
          p_ref_date
        ),
        p_ref_date - 730
      ) as primeira
    from public.habits h
    where h.user_id = p_user_id
  ),
  periodos as (
    select
      b.id,
      b.title,
      b.period,
      b.target,
      gs::date as inicio_do_periodo
    from base b
    cross join lateral generate_series(
      public.periodo_de(b.period, b.primeira),
      public.periodo_de(b.period, p_ref_date),
      case b.period
        when 'day' then interval '1 day'
        when 'week' then interval '1 week'
        else interval '1 month'
      end
    ) gs
    where b.period <> 'day'
      or b.weekdays is null
      or cardinality(b.weekdays) = 0
      or extract(dow from gs)::smallint = any (b.weekdays)
  ),
  totais as (
    select
      l.habit_id,
      public.periodo_de(h.period, d.entry_date) as inicio_do_periodo,
      sum(
        case
          when h.tracking = 'boolean' then (case when l.done then 1 else 0 end)
          else coalesce(l.amount, 0)
        end
      ) as total
    from public.habit_logs l
    join public.daily_entries d on d.id = l.entry_id
    join public.habits h on h.id = l.habit_id
    where d.user_id = p_user_id
    group by 1, 2
  ),
  marcados as (
    select
      p.id,
      p.title,
      p.period,
      coalesce(t.total, 0) >= p.target as cumpriu,
      row_number() over (partition by p.id order by p.inicio_do_periodo) as ordem
    from periodos p
    left join totais t
      on t.habit_id = p.id
     and t.inicio_do_periodo = p.inicio_do_periodo
  ),
  -- gaps and islands: a diferença entre as duas numerações é constante dentro
  -- de cada sequência
  ilhas as (
    select
      id,
      title,
      period,
      cumpriu,
      ordem,
      ordem - row_number() over (partition by id, cumpriu order by ordem) as ilha
    from marcados
  ),
  tamanhos as (
    select id, title, period, cumpriu, ilha, count(*)::int as tamanho, max(ordem) as fim
    from ilhas
    group by id, title, period, cumpriu, ilha
  ),
  ultimo as (
    select id, max(ordem) as ultima from marcados group by id
  ),
  atual as (
    select
      u.id,
      coalesce(
        (
          select t.tamanho from tamanhos t
          where t.id = u.id and t.cumpriu and t.fim = u.ultima
        ),
        (
          select t.tamanho from tamanhos t
          where t.id = u.id and t.cumpriu and t.fim = u.ultima - 1
            and not exists (
              select 1 from marcados m
              where m.id = u.id and m.ordem = u.ultima and m.cumpriu
            )
        ),
        0
      ) as sequencia
    from ultimo u
  )
  select
    b.id,
    b.title,
    case b.period when 'day' then 'dias' when 'week' then 'semanas' else 'meses' end,
    coalesce(a.sequencia, 0)::int,
    greatest(
      coalesce((select max(t.tamanho) from tamanhos t where t.id = b.id and t.cumpriu), 0),
      coalesce(a.sequencia, 0)
    )::int
  from base b
  left join atual a on a.id = b.id
  order by b.title;
$$;

-- --------------------------------------------------------- progresso da meta

create or replace view public.goal_progress
with (security_invoker = on) as
select
  g.id as goal_id,
  g.user_id,
  g.area_id,
  g.title,
  g.type,
  g.direction,
  g.target_value,
  g.unit,
  g.start_date,
  g.due_date,
  g.status,
  coalesce(m.total, 0) as accumulated,
  case
    when g.target_value is null or g.target_value = 0 then null
    else coalesce(m.total, 0) / g.target_value
  end as ratio,
  case
    when g.due_date is null then null
    else greatest(0, g.due_date - current_date)
  end as days_left,
  -- o que falta dividido pelos dias que sobram. Em meta de redução isso é
  -- quanto ainda cabe por dia.
  case
    when g.due_date is null or g.target_value is null then null
    when g.due_date <= current_date then greatest(0, g.target_value - coalesce(m.total, 0))
    else greatest(0, g.target_value - coalesce(m.total, 0)) / (g.due_date - current_date)
  end as required_pace
from public.goals g
left join lateral (
  select sum(ml.value) as total
  from public.metric_logs ml
  join public.daily_entries d on d.id = ml.entry_id
  where ml.goal_id = g.id
    and d.entry_date between g.start_date and coalesce(g.due_date, current_date)
) m on true;

-- ------------------------------------------------------- fechamento mensal

create or replace view public.finance_monthly
with (security_invoker = on) as
select
  user_id,
  date_trunc('month', entry_date)::date as month,
  coalesce(sum(amount) filter (where kind = 'income'), 0) as income,
  coalesce(sum(amount) filter (where kind = 'expense'), 0) as expense,
  coalesce(sum(amount) filter (where kind = 'income'), 0)
    - coalesce(sum(amount) filter (where kind = 'expense'), 0) as balance
from public.finance_entries
group by user_id, date_trunc('month', entry_date);

create or replace view public.finance_monthly_by_category
with (security_invoker = on) as
select
  e.user_id,
  date_trunc('month', e.entry_date)::date as month,
  e.category_id,
  c.name as category_name,
  c.kind,
  c.color,
  sum(e.amount) as total
from public.finance_entries e
join public.finance_categories c on c.id = e.category_id
group by e.user_id, date_trunc('month', e.entry_date), e.category_id, c.name, c.kind, c.color;
