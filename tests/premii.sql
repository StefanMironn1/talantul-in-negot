-- Run only against an isolated test database with docs/premii.sql installed.
-- All fixture data is rolled back, including temporary organizer access.
begin;
do $$
declare
  paid jsonb;
  a text := encode(extensions.gen_random_bytes(32),'hex');
  b text := encode(extensions.gen_random_bytes(32),'hex');
  auth text := encode(extensions.gen_random_bytes(32),'hex');
  one integer;
  two integer;
begin
  insert into village_private.organizer(digest) values(sha256(convert_to(auth,'utf8')))
    on conflict(singleton) do update set digest=excluded.digest;
  select jsonb_object_agg(i::text,5*((i-1)%8+1)+10*((i-1)/8)) into paid from generate_series(1,24) as i;
  set local role anon;
  assert public.village_ticket(a,paid-'24',780)->>'status'='unfinished';
  assert public.village_ticket(a,paid,779)->>'status'='unfinished';
  one := (public.village_ticket(a,paid,780)->>'ticket')::int;
  two := (public.village_ticket(b,paid,800)->>'ticket')::int;
  assert one<>two;
  assert (public.village_ticket(a,paid,780)->>'ticket')::int=one;
  assert public.village_handover(b,one,73,true)->>'status'='denied';
  assert public.village_handover(auth,one,73,false)->>'status'='ready';
  assert public.village_handover(auth,one,73,true)->>'status'='delivered';
  assert public.village_handover(auth,one,74,true)->>'status'='claimed';
  assert public.village_handover(auth,two,73,true)->>'status'='duplicate';
  assert public.village_ticket(a,paid,780)->>'status'='claimed';
  assert public.village_ticket(b,paid,780)->>'status'='ready';
  reset role;
end;
$$;
select count(*) as test_tickets,count(handed_at) as accepted from village_private.tickets;
rollback;
