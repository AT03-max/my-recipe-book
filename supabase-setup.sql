-- My recipe book: run this once in Supabase, under SQL Editor. Running it again is safe.

-- 1. WHO CAN ADD AND EDIT RECIPES
-- Put the email addresses of the people who may edit between the quotes, one per line.
create table if not exists public.editors (email text primary key);
insert into public.editors (email) values
  ('you@example.com'),
  ('friend@example.com')
on conflict do nothing;
delete from public.editors where email like '%@example.com';

-- 2. TABLES
create table if not exists public.recipes (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) < 300000),
  updated_at timestamptz not null default now()
);
create table if not exists public.favourites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipe_id text not null references public.recipes (id) on delete cascade,
  primary key (user_id, recipe_id)
);

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.editors e
    where lower(trim(e.email)) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- 3. ACCESS RULES: everyone can read recipes, only editors can change them,
--    and each person sees only their own favourites.
alter table public.editors enable row level security;
alter table public.recipes enable row level security;
alter table public.favourites enable row level security;

revoke all on public.editors, public.recipes, public.favourites from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.recipes to anon, authenticated;
grant insert, update, delete on public.recipes to authenticated;
grant select, insert, update, delete on public.favourites to authenticated;
revoke all on function public.is_editor() from public, anon;
grant execute on function public.is_editor() to authenticated;

drop policy if exists "anyone reads recipes" on public.recipes;
create policy "anyone reads recipes" on public.recipes for select to anon, authenticated using (true);
drop policy if exists "editors add recipes" on public.recipes;
create policy "editors add recipes" on public.recipes for insert to authenticated with check ((select public.is_editor()));
drop policy if exists "editors change recipes" on public.recipes;
create policy "editors change recipes" on public.recipes for update to authenticated using ((select public.is_editor())) with check ((select public.is_editor()));
drop policy if exists "editors delete recipes" on public.recipes;
create policy "editors delete recipes" on public.recipes for delete to authenticated using ((select public.is_editor()));
drop policy if exists "own favourites" on public.favourites;
create policy "own favourites" on public.favourites for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 4. PICTURES: photos of dishes are public, original screenshots are for editors only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', true, 5242880, array['image/jpeg']),
  ('originals', 'originals', false, 10485760, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "editors see pictures" on storage.objects;
create policy "editors see pictures" on storage.objects for select to authenticated using (bucket_id in ('photos', 'originals') and (select public.is_editor()));
drop policy if exists "editors add pictures" on storage.objects;
create policy "editors add pictures" on storage.objects for insert to authenticated with check (bucket_id in ('photos', 'originals') and (select public.is_editor()));
drop policy if exists "editors delete pictures" on storage.objects;
create policy "editors delete pictures" on storage.objects for delete to authenticated using (bucket_id in ('photos', 'originals') and (select public.is_editor()));

-- 5. YOUR RECIPES SO FAR
insert into public.recipes (id, data) values
  ('rmxz6k56gv9nr0', $recipe${"category": "dessert", "cook": 35, "created": 1797972548182, "images": [], "ingredients": ["# For the cake", "1½ cups flour", "1 cup Dutch processed cocoa powder", "1 teaspoon salt", "1½ teaspoons baking soda", "½ teaspoon baking powder", "1½ cups stout", "1 tablespoon vanilla extract", "1 tablespoon espresso powder", "1 cup butter, softened", "1½ cups sugar", "3 eggs", "½ cup mayonnaise", "4 ounces dark chocolate, chopped", "# For the buttercream", "1½ cups butter, softened", "1 tablespoon vanilla extract", "½ cup Dutch processed cocoa powder", "5 cups powdered sugar", "4-5 tablespoons milk, if needed", "# To decorate", "Fresh fruit, to decorate"], "notes": "Makes three 8-inch layers. Cool in the tins for about 10-15 minutes before turning out.", "photo": "/photos/cake.jpg", "prep": null, "servings": 12, "source": "Buzzfeed Tasty", "steps": ["# For the cake", "Preheat oven to 325˚F (160˚C)", "Prepare the tins | Grease and line three 8-inch cake tins with parchment paper.", "Sift the dry ingredients | In a large bowl, sift together {1½ cups flour}, {1 cup Dutch processed cocoa powder}, {1 teaspoon salt}, {1½ teaspoons baking soda} and {½ teaspoon baking powder}. Set aside.", "Mix the wet ingredients | In a large glass measuring cup, combine {1½ cups stout}, {1 tablespoon vanilla extract} and {1 tablespoon espresso powder}. Set aside.", "Cream butter and sugar, about 5 minutes | In a large mixing bowl, beat {1 cup butter, softened} and {1½ cups sugar} until light and fluffy. Scrape down the sides occasionally so everything creams evenly.", "Beat in the eggs | Add {3 eggs} one at a time. Make sure each egg is fully incorporated before adding the next.", "Add mayonnaise | Beat in {½ cup mayonnaise} until the mixture is smooth and creamy.", "Add a third of the dry mix | Beat until incorporated.", "Add a third of the wet mix | Mix until the batter comes together.", "Repeat until everything is added | Keep alternating dry and wet ingredients until all are incorporated.", "Fold in the chocolate | Using a rubber scraper, fold {4 ounces dark chocolate, chopped} into the batter.", "Divide the batter between the tins | Distribute it evenly between the 3 prepared cake tins.", "Bake for about 35 minutes | The cakes are done when a toothpick inserted into the center comes out clean.", "Cool in the tins for 10-15 minutes | Set the cakes on a cooling rack until the outside of the pan is cool enough to touch.", "Release the cakes from the tins | Loosen the edges with a butter knife. Place a large plate over the tin and invert to release the cake.", "Cool the cakes completely | Remove the parchment paper from the bottom. Slide the cake back onto the cooling rack. Repeat for the other two layers.", "# For the buttercream", "Start the buttercream while the cakes cool | Prepare it while the cakes are cooling.", "Beat butter and vanilla | In a large bowl, beat together {1½ cups butter, softened} and {1 tablespoon vanilla extract}.", "Gradually add the remaining ingredients | Beat in {½ cup Dutch processed cocoa powder}, {5 cups powdered sugar} and {4-5 tablespoons milk}, if needed. Keep beating until everything is incorporated and the frosting is light and fluffy.", "# To decorate", "Decorate to your liking | Top with {fresh fruit}.", "Enjoy!"], "title": "The Ultimate Chocolate Cake", "unit": "servings", "updated": 1797974395477}$recipe$::jsonb)
on conflict (id) do nothing;
