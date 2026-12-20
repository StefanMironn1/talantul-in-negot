-- Păstrăm semnătura, permisiunile și toate celelalte verificări din clasament.
do $$
declare
  definition text := pg_get_functiondef('public.submit_result(text,text,integer,integer,integer,text)'::regprocedure);
begin
  if position('p_test > 105 or p_score' in definition) > 0 then return; end if;
  if position('p_test > 63 or p_score' in definition) = 0 then
    raise exception 'Verifică definiția actuală a funcției submit_result';
  end if;
  execute replace(definition, 'p_test > 63 or p_score', 'p_test > 105 or p_score');
end;
$$;
