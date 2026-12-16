-- Comptes autorisés à utiliser la clé API et à stocker des données
create table public.autorises (email text primary key);
alter table public.autorises enable row level security;
create policy "voir son autorisation" on public.autorises for select to authenticated
  using (lower(email) = lower((select auth.jwt()) ->> 'email'));

create or replace function public.est_autorise() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.autorises a where lower(a.email) = lower((select auth.jwt()) ->> 'email'))
$$;
revoke execute on function public.est_autorise() from public, anon;
grant execute on function public.est_autorise() to authenticated;

-- Données de la famille (profils, activités, résultats) : une ligne par clé
create table public.donnees (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cle text not null,
  valeur jsonb,
  maj timestamptz not null default now(),
  primary key (user_id, cle)
);
alter table public.donnees enable row level security;
create policy "lecture perso" on public.donnees for select to authenticated using ((select auth.uid()) = user_id and (select public.est_autorise()));
create policy "ajout perso" on public.donnees for insert to authenticated with check ((select auth.uid()) = user_id and (select public.est_autorise()));
create policy "maj perso" on public.donnees for update to authenticated using ((select auth.uid()) = user_id and (select public.est_autorise())) with check ((select auth.uid()) = user_id);
create policy "suppr perso" on public.donnees for delete to authenticated using ((select auth.uid()) = user_id and (select public.est_autorise()));
-- Puis : insert into public.autorises (email) values ('ton@email');
