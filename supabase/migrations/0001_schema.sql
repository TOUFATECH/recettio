-- ==========================================================================
-- Recettio — schéma de la base (Supabase auto-hébergé sur le VPS, projet recettio-supabase).
-- Comptes : Supabase Auth (auth.users). Toutes les tables ont la sécurité par ligne (RLS) :
-- chaque membre ne voit et ne modifie que ses propres données (stock, courses, commandes, favoris).
-- Migration rejouable (if not exists / create or replace).
-- ==========================================================================

set client_min_messages = warning;

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Texte comparable : minuscules, sans accents (« Œufs » = « oeufs », « Piment » = « piment »).
create or replace function public.normaliser(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select trim(lower(replace(replace(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, '')), 'œ', 'oe'), 'Œ', 'oe')))
$$;

-- --------------------------------------------------------------------------
-- Profils des membres (un par compte). Régimes et allergies = données sensibles : lisibles par leur seul titulaire.
-- --------------------------------------------------------------------------
create table if not exists public.profils (
  id         uuid primary key references auth.users (id) on delete cascade,
  pseudo     text not null check (char_length(pseudo) between 2 and 40),
  regimes    text[] not null default '{}',   -- ex. {vegetarien, sans-gluten, halal}
  allergies  text[] not null default '{}',   -- ex. {arachide, lait}
  langue     text not null default 'fr' check (langue in ('fr', 'en', 'shi')),
  cree_le    timestamptz not null default now()
);
alter table public.profils enable row level security;
drop policy if exists "profil : lecture par son titulaire" on public.profils;
create policy "profil : lecture par son titulaire" on public.profils for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profil : modification par son titulaire" on public.profils;
create policy "profil : modification par son titulaire" on public.profils for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Crée le profil à l'inscription (pseudo choisi au formulaire, sinon début de l'adresse e-mail).
create or replace function public.creer_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_pseudo text;
begin
  v_pseudo := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'pseudo'), ''), split_part(coalesce(new.email, ''), '@', 1)), 40);
  -- Pseudo trop court (adresse « a@… ») : on en fabrique un, sinon l'inscription échouerait.
  if char_length(coalesce(v_pseudo, '')) < 2 then
    v_pseudo := 'membre-' || left(new.id::text, 4);
  end if;
  insert into public.profils (id, pseudo) values (new.id, v_pseudo) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists creer_profil on auth.users;
create trigger creer_profil after insert on auth.users for each row execute function public.creer_profil();

-- --------------------------------------------------------------------------
-- Ingrédients du monde (catalogue de référence, écrit par Recettio uniquement).
-- « basique » : produits supposés présents dans toute cuisine (sel, poivre, huile, eau).
-- --------------------------------------------------------------------------
create table if not exists public.ingredients (
  id          bigint generated always as identity primary key,
  slug        text not null unique,
  nom         text not null,
  categorie   text not null default 'epicerie',
  allergenes  text[] not null default '{}',  -- 14 allergènes réglementaires : gluten, lait, oeuf, poisson, crustaces, arachide, soja, fruits-a-coque, celeri, moutarde, sesame, sulfites, lupin, mollusques
  synonymes   text[] not null default '{}',  -- autres noms (dont noms locaux, ex. « mataba » = feuilles de manioc)
  basique     boolean not null default false,
  porc        boolean not null default false, -- pour le filtre « sans porc »
  animal      text not null default 'non' check (animal in ('non', 'viande', 'poisson', 'oeuf-lait')) -- pour végétarien / vegan
);
create index if not exists ingredients_nom_trgm on public.ingredients using gin (public.normaliser(nom) extensions.gin_trgm_ops);
alter table public.ingredients enable row level security;
drop policy if exists "ingrédients : lecture publique" on public.ingredients;
create policy "ingrédients : lecture publique" on public.ingredients for select to anon, authenticated using (true);

-- --------------------------------------------------------------------------
-- Recettes : catalogue Recettio (source « recettio »), recettes des membres (« membre »),
-- recettes générées par l'IA pour un membre (« ia », privées tant qu'il ne les publie pas).
-- --------------------------------------------------------------------------
create table if not exists public.recettes (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre          text not null check (char_length(titre) between 3 and 120),
  description    text not null default '' check (char_length(description) <= 600),
  image_url      text,
  origine        text not null default '',          -- pays ou région : « Mayotte », « Inde », « Maghreb »…
  categorie      text not null default 'plat' check (categorie in ('entree', 'plat', 'dessert', 'petit-dejeuner', 'accompagnement', 'boisson')),
  temps_min      int not null default 30 check (temps_min between 1 and 1440),
  difficulte     text not null default 'facile' check (difficulte in ('facile', 'moyen', 'difficile')),
  portions       int not null default 4 check (portions between 1 and 50),
  regimes        text[] not null default '{}',      -- calculé par trigger : vegetarien, vegan, sans-gluten, sans-lactose, sans-porc, sans-oeuf
  allergenes     text[] not null default '{}',      -- calculé par trigger à partir des ingrédients
  etapes         jsonb not null default '[]',       -- [{ "texte": "…", "minuteur_s": 600 }]
  a_preparer     text[] not null default '{}',      -- préparations à faire avant (« Mariner le poisson 15 min »)
  auteur_id      uuid references auth.users (id) on delete set null,
  auteur_pseudo  text,
  source         text not null default 'membre' check (source in ('recettio', 'membre', 'ia')),
  publiee        boolean not null default true,
  likes_count    int not null default 0,
  favoris_count  int not null default 0,
  cree_le        timestamptz not null default now(),
  modifie_le     timestamptz not null default now()
);
create index if not exists recettes_titre_trgm on public.recettes using gin (public.normaliser(titre) extensions.gin_trgm_ops);
create index if not exists recettes_auteur on public.recettes (auteur_id);
alter table public.recettes enable row level security;
drop policy if exists "recettes : lecture des publiées et des siennes" on public.recettes;
create policy "recettes : lecture des publiées et des siennes" on public.recettes for select to anon, authenticated
  using (publiee or auteur_id = (select auth.uid()));
drop policy if exists "recettes : création par un membre" on public.recettes;
create policy "recettes : création par un membre" on public.recettes for insert to authenticated
  with check (auteur_id = (select auth.uid()) and source in ('membre', 'ia'));
drop policy if exists "recettes : modification par l'auteur" on public.recettes;
create policy "recettes : modification par l'auteur" on public.recettes for update to authenticated
  using (auteur_id = (select auth.uid()) and source in ('membre', 'ia'))
  with check (auteur_id = (select auth.uid()) and source in ('membre', 'ia'));
drop policy if exists "recettes : suppression par l'auteur" on public.recettes;
create policy "recettes : suppression par l'auteur" on public.recettes for delete to authenticated
  using (auteur_id = (select auth.uid()) and source in ('membre', 'ia'));

-- Compteurs et pseudo protégés : un membre ne peut pas gonfler ses likes ni changer de pseudo affiché à la main.
create or replace function public.proteger_recette() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.likes_count := 0;
    new.favoris_count := 0;
    -- Régimes et allergènes : jamais saisis à la main, recalculés depuis les ingrédients (recalculer_regimes).
    -- Le catalogue Recettio (inséré par le serveur, profondeur 1 aussi) les recalcule de la même façon.
    new.regimes := '{}';
    new.allergenes := '{}';
    new.auteur_pseudo := (select pseudo from public.profils where id = new.auteur_id);
  else
    -- Compteurs, régimes et allergènes ne changent que par les triggers (profondeur > 1)
    if pg_trigger_depth() = 1 then
      new.likes_count := old.likes_count;
      new.favoris_count := old.favoris_count;
      new.regimes := old.regimes;
      new.allergenes := old.allergenes;
      new.auteur_pseudo := old.auteur_pseudo;
      new.auteur_id := old.auteur_id;
      new.source := old.source;
    end if;
    new.modifie_le := now();
  end if;
  return new;
end $$;
drop trigger if exists proteger_recette on public.recettes;
create trigger proteger_recette before insert or update on public.recettes for each row execute function public.proteger_recette();

-- --------------------------------------------------------------------------
-- Ingrédients d'une recette : nom affiché + lien vers le catalogue (pour la recherche « avec ce que j'ai »).
-- --------------------------------------------------------------------------
create table if not exists public.recette_ingredients (
  id             bigint generated always as identity primary key,
  recette_id     uuid not null references public.recettes (id) on delete cascade,
  ingredient_id  bigint references public.ingredients (id) on delete set null,
  nom            text not null check (char_length(nom) between 1 and 80),
  quantite       numeric check (quantite is null or quantite > 0),
  unite          text not null default '',
  optionnel      boolean not null default false,
  ordre          int not null default 0
);
create index if not exists recette_ingredients_recette on public.recette_ingredients (recette_id);
create index if not exists recette_ingredients_ingredient on public.recette_ingredients (ingredient_id);
alter table public.recette_ingredients enable row level security;
drop policy if exists "ingrédients de recette : lecture si recette visible" on public.recette_ingredients;
create policy "ingrédients de recette : lecture si recette visible" on public.recette_ingredients for select to anon, authenticated
  using (exists (select 1 from public.recettes r where r.id = recette_id and (r.publiee or r.auteur_id = (select auth.uid()))));
drop policy if exists "ingrédients de recette : écriture par l'auteur" on public.recette_ingredients;
create policy "ingrédients de recette : écriture par l'auteur" on public.recette_ingredients for all to authenticated
  using (exists (select 1 from public.recettes r where r.id = recette_id and r.auteur_id = (select auth.uid()) and r.source in ('membre', 'ia')))
  with check (exists (select 1 from public.recettes r where r.id = recette_id and r.auteur_id = (select auth.uid()) and r.source in ('membre', 'ia')));

-- Rattache automatiquement un ingrédient saisi (« Tomates ») au catalogue, s'il le reconnaît.
create or replace function public.resoudre_un_ingredient(p_nom text) returns bigint
language sql stable set search_path = '' as $$
  select i.id from public.ingredients i
  where public.normaliser(i.nom) = public.normaliser(p_nom)
     or public.normaliser(p_nom) = any (select public.normaliser(s) from unnest(i.synonymes) s)
     or public.normaliser(i.nom) || 's' = public.normaliser(p_nom)            -- pluriel simple
     or public.normaliser(i.nom) = public.normaliser(p_nom) || 's'
  order by i.id limit 1
$$;

create or replace function public.rattacher_ingredient() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.ingredient_id is null then
    new.ingredient_id := public.resoudre_un_ingredient(new.nom);
  end if;
  return new;
end $$;
drop trigger if exists rattacher_ingredient on public.recette_ingredients;
create trigger rattacher_ingredient before insert or update of nom on public.recette_ingredients for each row execute function public.rattacher_ingredient();

-- Recalcule les allergènes et les régimes d'une recette à partir de ses ingrédients (jamais « devinés »).
create or replace function public.recalculer_regimes(p_recette uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_allergenes text[];
  v_viande boolean; v_poisson boolean; v_oeuf_lait boolean; v_porc boolean; v_inconnu boolean;
  v_regimes text[] := '{}';
begin
  select coalesce(array_agg(distinct a) filter (where a is not null), '{}'),
         coalesce(bool_or(i.animal = 'viande'), false),
         coalesce(bool_or(i.animal = 'poisson'), false),
         coalesce(bool_or(i.animal = 'oeuf-lait'), false),
         coalesce(bool_or(i.porc), false),
         coalesce(bool_or(ri.ingredient_id is null), false)
    into v_allergenes, v_viande, v_poisson, v_oeuf_lait, v_porc, v_inconnu
  from public.recette_ingredients ri
  left join public.ingredients i on i.id = ri.ingredient_id
  left join lateral unnest(i.allergenes) a on true
  where ri.recette_id = p_recette;

  -- Un ingrédient inconnu du catalogue empêche toute garantie : aucun régime n'est alors affiché.
  if not v_inconnu then
    if not v_viande and not v_poisson then v_regimes := array_append(v_regimes, 'vegetarien'); end if;
    if not v_viande and not v_poisson and not v_oeuf_lait then v_regimes := array_append(v_regimes, 'vegan'); end if;
    if not ('gluten' = any (v_allergenes)) then v_regimes := array_append(v_regimes, 'sans-gluten'); end if;
    if not ('lait' = any (v_allergenes)) then v_regimes := array_append(v_regimes, 'sans-lactose'); end if;
    if not ('oeuf' = any (v_allergenes)) then v_regimes := array_append(v_regimes, 'sans-oeuf'); end if;
    if not v_porc then v_regimes := array_append(v_regimes, 'sans-porc'); end if;
  end if;

  update public.recettes set allergenes = v_allergenes, regimes = v_regimes where id = p_recette;
end $$;

create or replace function public.declencher_regimes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.recalculer_regimes(coalesce(new.recette_id, old.recette_id));
  return null;
end $$;
drop trigger if exists declencher_regimes on public.recette_ingredients;
create trigger declencher_regimes after insert or update or delete on public.recette_ingredients for each row execute function public.declencher_regimes();

-- --------------------------------------------------------------------------
-- Likes (« j'aime », compteur public) et favoris (carnet personnel).
-- --------------------------------------------------------------------------
create table if not exists public.likes (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recette_id uuid not null references public.recettes (id) on delete cascade,
  cree_le    timestamptz not null default now(),
  primary key (user_id, recette_id)
);
create table if not exists public.favoris (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recette_id uuid not null references public.recettes (id) on delete cascade,
  cree_le    timestamptz not null default now(),
  primary key (user_id, recette_id)
);
alter table public.likes enable row level security;
alter table public.favoris enable row level security;
drop policy if exists "likes : les siens" on public.likes;
create policy "likes : les siens" on public.likes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "favoris : les siens" on public.favoris;
create policy "favoris : les siens" on public.favoris for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Tient à jour les compteurs likes_count / favoris_count de la recette.
create or replace function public.compter_reactions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_delta int := case when tg_op = 'INSERT' then 1 else -1 end;
begin
  if tg_table_name = 'likes' then
    update public.recettes set likes_count = greatest(0, likes_count + v_delta) where id = coalesce(new.recette_id, old.recette_id);
  else
    update public.recettes set favoris_count = greatest(0, favoris_count + v_delta) where id = coalesce(new.recette_id, old.recette_id);
  end if;
  return null;
end $$;
drop trigger if exists compter_likes on public.likes;
create trigger compter_likes after insert or delete on public.likes for each row execute function public.compter_reactions();
drop trigger if exists compter_favoris on public.favoris;
create trigger compter_favoris after insert or delete on public.favoris for each row execute function public.compter_reactions();

-- --------------------------------------------------------------------------
-- Garde-manger (stock) et liste de courses d'un membre.
-- --------------------------------------------------------------------------
create table if not exists public.stock (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ingredient_id  bigint references public.ingredients (id) on delete set null,
  nom            text not null check (char_length(nom) between 1 and 80),
  quantite       numeric check (quantite is null or quantite > 0),
  unite          text not null default '',
  peremption     date,
  ajoute_le      timestamptz not null default now()
);
create table if not exists public.courses (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ingredient_id  bigint references public.ingredients (id) on delete set null,
  nom            text not null check (char_length(nom) between 1 and 80),
  quantite       numeric check (quantite is null or quantite > 0),
  unite          text not null default '',
  recette_id     uuid references public.recettes (id) on delete set null,
  coche          boolean not null default false,
  ajoute_le      timestamptz not null default now()
);
create index if not exists stock_user on public.stock (user_id);
create index if not exists courses_user on public.courses (user_id);
alter table public.stock enable row level security;
alter table public.courses enable row level security;
drop policy if exists "stock : le sien" on public.stock;
create policy "stock : le sien" on public.stock for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "courses : les siennes" on public.courses;
create policy "courses : les siennes" on public.courses for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.rattacher_ingredient_simple() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.ingredient_id is null then new.ingredient_id := public.resoudre_un_ingredient(new.nom); end if;
  return new;
end $$;
drop trigger if exists rattacher_stock on public.stock;
create trigger rattacher_stock before insert or update of nom on public.stock for each row execute function public.rattacher_ingredient_simple();
drop trigger if exists rattacher_courses on public.courses;
create trigger rattacher_courses before insert or update of nom on public.courses for each row execute function public.rattacher_ingredient_simple();

-- --------------------------------------------------------------------------
-- Commandes : la liste de courses envoyée à un magasin partenaire (retrait ou livraison).
-- Le membre crée et peut annuler tant que la commande n'est pas acceptée ; le reste est géré côté magasin.
-- --------------------------------------------------------------------------
create table if not exists public.commandes (
  id          uuid primary key default gen_random_uuid(),
  numero      bigint generated always as identity,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  statut      text not null default 'envoyee' check (statut in ('envoyee', 'acceptee', 'prete', 'livree', 'annulee')),
  mode        text not null check (mode in ('retrait', 'livraison')),
  magasin     text not null default '' check (char_length(magasin) <= 120),
  adresse     text not null default '' check (char_length(adresse) <= 300),
  creneau     text not null default '' check (char_length(creneau) <= 80),
  telephone   text not null check (telephone ~ '^[0-9 +().-]{6,20}$'),
  note        text not null default '' check (char_length(note) <= 500),
  cree_le     timestamptz not null default now(),
  constraint livraison_avec_adresse check (mode = 'retrait' or char_length(adresse) >= 5)
);
create table if not exists public.commande_lignes (
  id           bigint generated always as identity primary key,
  commande_id  uuid not null references public.commandes (id) on delete cascade,
  nom          text not null check (char_length(nom) between 1 and 80),
  quantite     numeric check (quantite is null or quantite > 0),
  unite        text not null default ''
);
create index if not exists commandes_user on public.commandes (user_id, cree_le desc);
create index if not exists commande_lignes_commande on public.commande_lignes (commande_id);
alter table public.commandes enable row level security;
alter table public.commande_lignes enable row level security;
drop policy if exists "commandes : lecture des siennes" on public.commandes;
create policy "commandes : lecture des siennes" on public.commandes for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "commandes : création des siennes" on public.commandes;
create policy "commandes : création des siennes" on public.commandes for insert to authenticated with check (user_id = (select auth.uid()) and statut = 'envoyee');
drop policy if exists "lignes : lecture des siennes" on public.commande_lignes;
create policy "lignes : lecture des siennes" on public.commande_lignes for select to authenticated
  using (exists (select 1 from public.commandes c where c.id = commande_id and c.user_id = (select auth.uid())));
drop policy if exists "lignes : ajout aux commandes envoyées" on public.commande_lignes;
create policy "lignes : ajout aux commandes envoyées" on public.commande_lignes for insert to authenticated
  with check (exists (select 1 from public.commandes c where c.id = commande_id and c.user_id = (select auth.uid()) and c.statut = 'envoyee'));

-- Annulation par le membre, seulement tant que le magasin n'a pas accepté la commande.
create or replace function public.annuler_commande(p_commande uuid) returns boolean
language sql security definer set search_path = '' as $$
  with maj as (
    update public.commandes set statut = 'annulee'
    where id = p_commande and user_id = (select auth.uid()) and statut = 'envoyee'
    returning 1
  ) select exists (select 1 from maj)
$$;
revoke all on function public.annuler_commande(uuid) from public, anon;
grant execute on function public.annuler_commande(uuid) to authenticated;

-- --------------------------------------------------------------------------
-- Quotas d'IA par membre et par jour (analyse de photo, génération de recette) : maîtrise de la facture.
-- --------------------------------------------------------------------------
create table if not exists public.usage_ia (
  user_id  uuid not null references auth.users (id) on delete cascade,
  jour     date not null default current_date,
  type     text not null check (type in ('photo', 'texte', 'recette')),
  nombre   int not null default 0,
  primary key (user_id, jour, type)
);
alter table public.usage_ia enable row level security;
drop policy if exists "usage IA : lecture du sien" on public.usage_ia;
create policy "usage IA : lecture du sien" on public.usage_ia for select to authenticated using (user_id = (select auth.uid()));

-- Réserve une utilisation de l'IA ; renvoie faux si le quota du jour est atteint.
create or replace function public.reserver_ia(p_type text, p_max int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_nombre int;
begin
  if (select auth.uid()) is null then return false; end if;
  insert into public.usage_ia (user_id, jour, type, nombre) values ((select auth.uid()), current_date, p_type, 1)
  on conflict (user_id, jour, type) do update set nombre = public.usage_ia.nombre + 1
  returning nombre into v_nombre;
  return v_nombre <= least(p_max, 100);
end $$;
revoke all on function public.reserver_ia(text, int) from public, anon;
grant execute on function public.reserver_ia(text, int) to authenticated;

-- --------------------------------------------------------------------------
-- Recherche : relier des noms saisis ou reconnus sur une photo au catalogue d'ingrédients.
-- --------------------------------------------------------------------------
create or replace function public.resoudre_ingredients(p_noms text[])
returns table (saisi text, ingredient_id bigint, slug text, nom text, exact boolean)
language sql stable set search_path = '' as $$
  select s.saisi, m.id, m.slug, m.nom, m.exact
  from unnest(p_noms) as s(saisi)
  left join lateral (
    select i.id, i.slug, i.nom, true as exact from public.ingredients i where i.id = public.resoudre_un_ingredient(s.saisi)
    union all
    select i.id, i.slug, i.nom, false from public.ingredients i
    where public.resoudre_un_ingredient(s.saisi) is null
      and extensions.similarity(public.normaliser(i.nom), public.normaliser(s.saisi)) > 0.45
    order by exact desc
    limit 1
  ) m on true
$$;

-- Plats possibles avec les ingrédients donnés, du plus faisable au moins faisable.
-- Les ingrédients « basiques » (sel, huile…) et optionnels ne comptent pas comme manquants.
create or replace function public.recettes_possibles(
  p_ingredients bigint[],
  p_regimes text[] default '{}',
  p_temps_max int default null,
  p_categorie text default null,
  p_exclure text[] default '{}',          -- allergènes à exclure (allergies du membre)
  p_limite int default 30
)
returns table (
  id uuid, slug text, titre text, description text, image_url text, origine text, categorie text,
  temps_min int, difficulte text, regimes text[], likes_count int,
  total int, presents int, manquants text[], score numeric
)
language sql stable set search_path = '' as $$
  with besoins as (
    select ri.recette_id,
           count(*) filter (where not ri.optionnel and not coalesce(i.basique, false)) as total,
           count(*) filter (where not ri.optionnel and not coalesce(i.basique, false) and ri.ingredient_id = any (p_ingredients)) as presents,
           coalesce(array_agg(ri.nom order by ri.ordre) filter (where not ri.optionnel and not coalesce(i.basique, false) and not (coalesce(ri.ingredient_id, -1) = any (p_ingredients))), '{}') as manquants,
           count(*) filter (where ri.ingredient_id = any (p_ingredients)) as touches
    from public.recette_ingredients ri
    left join public.ingredients i on i.id = ri.ingredient_id
    group by ri.recette_id
  )
  select r.id, r.slug, r.titre, r.description, r.image_url, r.origine, r.categorie,
         r.temps_min, r.difficulte, r.regimes, r.likes_count,
         b.total::int, b.presents::int, b.manquants,
         round(case when b.total = 0 then 0 else b.presents::numeric / b.total end, 3) as score
  from public.recettes r
  join besoins b on b.recette_id = r.id
  where (r.publiee or r.auteur_id = (select auth.uid()))
    and b.touches > 0
    and r.regimes @> coalesce(p_regimes, '{}')
    and not (r.allergenes && coalesce(p_exclure, '{}'))
    and (p_temps_max is null or r.temps_min <= p_temps_max)
    and (p_categorie is null or r.categorie = p_categorie)
  order by cardinality(b.manquants) asc, score desc, r.likes_count desc, r.temps_min asc
  limit least(greatest(coalesce(p_limite, 30), 1), 60)
$$;

-- Recherche texte dans les recettes (titre, origine, description), sans tenir compte des accents.
create or replace function public.chercher_recettes(
  p_texte text default '',
  p_regimes text[] default '{}',
  p_temps_max int default null,
  p_categorie text default null,
  p_origine text default null,
  p_limite int default 48,
  p_decalage int default 0
)
returns setof public.recettes
language sql stable set search_path = '' as $$
  select r.* from public.recettes r
  where (r.publiee or r.auteur_id = (select auth.uid()))
    and (coalesce(p_texte, '') = ''
         or public.normaliser(r.titre || ' ' || r.origine || ' ' || r.description) like '%' || public.normaliser(p_texte) || '%'
         or extensions.similarity(public.normaliser(r.titre), public.normaliser(p_texte)) > 0.3
         or exists (select 1 from public.recette_ingredients ri where ri.recette_id = r.id and public.normaliser(ri.nom) like '%' || public.normaliser(p_texte) || '%'))
    and r.regimes @> coalesce(p_regimes, '{}')
    and (p_temps_max is null or r.temps_min <= p_temps_max)
    and (p_categorie is null or r.categorie = p_categorie)
    and (p_origine is null or public.normaliser(r.origine) = public.normaliser(p_origine))
  order by (case when coalesce(p_texte, '') = '' then 0 else extensions.similarity(public.normaliser(r.titre), public.normaliser(p_texte)) end) desc,
           r.likes_count desc, r.cree_le desc
  limit least(greatest(coalesce(p_limite, 48), 1), 96) offset greatest(coalesce(p_decalage, 0), 0)
$$;

-- --------------------------------------------------------------------------
-- Droits explicites (les nouvelles tables n'en reçoivent plus d'office).
-- --------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.ingredients, public.recettes, public.recette_ingredients to anon, authenticated;
grant insert, update, delete on public.recettes, public.recette_ingredients to authenticated;
grant select, insert, delete on public.likes, public.favoris to authenticated;
grant select, insert, update, delete on public.stock, public.courses to authenticated;
grant select, update on public.profils to authenticated;
grant select, insert on public.commandes, public.commande_lignes to authenticated;
grant select on public.usage_ia to authenticated;
grant execute on function public.normaliser(text), public.resoudre_un_ingredient(text), public.resoudre_ingredients(text[]),
  public.recettes_possibles(bigint[], text[], int, text, text[], int),
  public.chercher_recettes(text, text[], int, text, text, int, int) to anon, authenticated;
grant all on all tables in schema public to service_role;

-- --------------------------------------------------------------------------
-- Stockage des photos de recettes des membres : bucket public en lecture, écriture dans son propre dossier.
-- --------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recettes', 'recettes', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "photos recettes : ajout dans son dossier" on storage.objects;
create policy "photos recettes : ajout dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'recettes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "photos recettes : suppression dans son dossier" on storage.objects;
create policy "photos recettes : suppression dans son dossier" on storage.objects for delete to authenticated
  using (bucket_id = 'recettes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Lecture de ses propres fichiers : nécessaire au Storage pour supprimer une photo (remove) de son dossier.
drop policy if exists "photos recettes : lecture dans son dossier" on storage.objects;
create policy "photos recettes : lecture dans son dossier" on storage.objects for select to authenticated
  using (bucket_id = 'recettes' and (storage.foldername(name))[1] = (select auth.uid())::text);
