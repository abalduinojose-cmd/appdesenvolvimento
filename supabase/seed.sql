-- Semente para desenvolvimento local (`supabase db reset`).
--
-- Em produção não é preciso rodar nada: o gatilho handle_new_user já semeia a
-- configuração no momento em que a conta é criada. Este arquivo serve para
-- reconfigurar um usuário que já existe no banco local.

do $$
declare
  v_usuario uuid;
begin
  select id into v_usuario from auth.users order by created_at limit 1;

  if v_usuario is null then
    raise notice 'Nenhum usuário no auth ainda. Entre uma vez pelo magic link e rode de novo.';
    return;
  end if;

  perform public.semear_configuracao_inicial(v_usuario);
  raise notice 'Configuração inicial garantida para o usuário %', v_usuario;
end;
$$;
