-- Hangar : base de votes publique. À exécuter UNE fois dans Supabase > SQL Editor > New query > Run.
-- Données minimales : un identifiant anonyme, les noms proposés et les « j'aime ». Aucun nom, aucun e-mail.

create table if not exists public.requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40 and name !~ '[<>{}\[\]\\"`$%^*=+|~#@&;:!?]' and name !~ '[[:cntrl:]]'),
  k text not null check (k ~ '^[a-z0-9]{2,60}$'),
  cat text not null check (cat in ('avion','helico','char','blinde','navire','voiture','arme','autre')),
  created_at timestamptz not null default now()
);
create index if not exists requests_k_idx on public.requests (k);

create table if not exists public.likes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  k text not null check (k ~ '^[a-z0-9]{2,60}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, k)
);

alter table public.requests enable row level security;
alter table public.likes enable row level security;

-- Chaque visiteur ne voit et ne modifie que ses propres lignes.
create policy "mes demandes - lecture" on public.requests for select to authenticated using (user_id = auth.uid());
create policy "mes demandes - ajout" on public.requests for insert to authenticated
  with check (user_id = auth.uid() and (select count(*) from public.requests r where r.user_id = auth.uid()) < 40);
create policy "mes demandes - suppression" on public.requests for delete to authenticated using (user_id = auth.uid());
create policy "mes likes - lecture" on public.likes for select to authenticated using (user_id = auth.uid());
create policy "mes likes - ajout" on public.likes for insert to authenticated
  with check (user_id = auth.uid() and (select count(*) from public.likes l where l.user_id = auth.uid()) < 500);
create policy "mes likes - suppression" on public.likes for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.requests, public.likes to authenticated;

-- Classement public : uniquement des totaux par véhicule, jamais les identifiants.
create or replace view public.ranking as
  select r.k,
         (array_agg(r.name order by r.created_at))[1] as name,
         (array_agg(r.cat order by r.created_at))[1] as cat,
         min(r.created_at) as created_at,
         count(distinct r.user_id) as proposers,
         (select count(*) from public.likes l where l.k = r.k) as likes
  from public.requests r
  group by r.k;
revoke all on public.ranking from public;
grant select on public.ranking to anon, authenticated;

-- Suppression automatique des votants inactifs depuis 12 mois (et de leurs votes, par cascade).
create extension if not exists pg_cron;
select cron.schedule('hangar-purge', '15 3 * * *',
  $$delete from auth.users where is_anonymous and coalesce(last_sign_in_at, created_at) < now() - interval '12 months'$$);

-- Modération : pour retirer une demande, Table Editor > requests > supprimer la ligne
-- (ou : delete from public.requests where k = 'clevehicule';).
