-- Semente para desenvolvimento local (`supabase db reset`).
--
-- A configuração já entra pela migration, então isto só serve para garantir o
-- estado inicial em um banco que por algum motivo ficou sem ele. É idempotente
-- e não cria histórico: os números começam zerados de propósito.

insert into public.profiles (id, display_name)
values (public.dono(), 'Anderson')
on conflict (id) do nothing;

select public.semear_configuracao_inicial(public.dono());
