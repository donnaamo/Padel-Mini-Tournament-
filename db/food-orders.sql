-- Food orders on the sign-up list. Run once in Supabase, before publishing the page change.
-- Only adds things: existing sign-ups, slips and functions are not touched.
alter table public.tennis_signups add column if not exists food jsonb;
-- What the admin decided one player pays. Empty means the automatic price.
alter table public.tennis_signups add column if not exists amount integer check (amount >= 0);

-- The phone that signed up (it holds the token) can set, change or remove its own order.
create or replace function public.tennis_set_food(p_id uuid, p_token uuid, p_meal text, p_drink text, p_note text)
returns void language plpgsql security definer set search_path to '' as $$
declare m text := btrim(coalesce(p_meal,'')); d text := btrim(coalesce(p_drink,'')); n text := btrim(coalesce(p_note,''));
begin
  if not exists(select 1 from public.tennis_signup_private where signup_id=p_id and token=p_token) then raise exception 'Only the phone that signed up, or the organizer, can change this order.'; end if;
  if char_length(m)>80 or char_length(d)>40 or char_length(n)>200 then raise exception 'That order is too long.'; end if;
  update public.tennis_signups s set food=case when m='' then null else jsonb_build_object('meal',m,'drink',d,'note',n) end, amount=null -- a changed order goes back to the automatic price
    where s.id=p_id and s.cancelled_at is null
      and exists(select 1 from public.tennis_events e where e.id=s.event_id and e.status='active');
  if not found then raise exception 'This sign-up list is closed.'; end if;
end $$;
revoke all on function public.tennis_set_food(uuid,uuid,text,text,text) from public;
grant execute on function public.tennis_set_food(uuid,uuid,text,text,text) to anon, authenticated;
