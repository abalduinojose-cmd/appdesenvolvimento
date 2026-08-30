-- Estado inicial do app: as áreas, hábitos, a meta financeira e as categorias
-- reais. Não é exemplo descartável, é a configuração com que a conta nasce.

create or replace function public.semear_configuracao_inicial(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pessoal uuid;
  v_profissional uuid;
begin
  -- idempotente: rodar de novo em uma conta já configurada não duplica nada
  if exists (select 1 from public.areas where user_id = p_user_id) then
    return;
  end if;

  insert into public.areas (user_id, name, kind, color, sort_order)
  values (p_user_id, 'Pessoal', 'personal', '#ff9d2e', 1)
  returning id into v_pessoal;

  insert into public.areas (user_id, name, kind, color, sort_order)
  values (p_user_id, 'Profissional', 'professional', '#9b1e63', 2)
  returning id into v_profissional;

  insert into public.habits
    (user_id, area_id, title, tracking, unit, period, target, sort_order)
  values
    (p_user_id, v_pessoal, 'Treino', 'quantity', 'min', 'day', 60, 1),
    (p_user_id, v_pessoal, 'Corrida', 'boolean', null, 'week', 2, 2),
    (p_user_id, v_pessoal, 'Leitura', 'quantity', 'min', 'day', 30, 3),
    (p_user_id, v_pessoal, 'Conversa com Deus', 'quantity', 'min', 'day', 5, 4),
    (p_user_id, v_profissional, 'Prospecção de clientes', 'quantity', 'clientes', 'week', 20, 5);

  -- faturamento não é hábito de check-in: é meta acompanhada pelo módulo de
  -- finanças. Sem alvo mensal definido, aparece como painel e não como card
  -- de progresso.
  insert into public.goals
    (user_id, area_id, title, description, type, target_value, unit, direction, status)
  values (
    p_user_id,
    v_profissional,
    'Controle de faturamento e gastos',
    'Acompanhado pelo módulo de finanças. Sem alvo mensal definido.',
    'numeric',
    null,
    'R$',
    'increase',
    'active'
  );

  insert into public.finance_categories (user_id, name, kind, color, sort_order)
  values
    (p_user_id, 'Vendas', 'income', '#35c08a', 1),
    (p_user_id, 'Serviços', 'income', '#8b6bf2', 2),
    (p_user_id, 'Outros', 'income', '#8b86a8', 3),
    (p_user_id, 'Fixos', 'expense', '#e5484d', 1),
    (p_user_id, 'Marketing', 'expense', '#ff9d2e', 2),
    (p_user_id, 'Ferramentas', 'expense', '#8b6bf2', 3),
    (p_user_id, 'Impostos', 'expense', '#d4468f', 4),
    (p_user_id, 'Pessoal', 'expense', '#35c08a', 5),
    (p_user_id, 'Outros', 'expense', '#8b86a8', 6);
end;
$$;

-- A conta nasce configurada: o primeiro check-in já tem o que preencher.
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

  perform public.semear_configuracao_inicial(new.id);

  return new;
end;
$$;
