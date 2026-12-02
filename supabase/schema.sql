-- Run this in the Supabase SQL editor.
-- Safe to run again. It removes the category table and keeps these rows as menu options.
-- Then create one user under Authentication → Users (turn on Auto Confirm).

create table if not exists public.dishes (
  id uuid primary key default gen_random_uuid(),
  name_tr text not null,
  name_ar text not null,
  price numeric(10, 2) not null default 0,
  image_path text,
  sort_order int not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

alter table if exists public.dishes drop constraint if exists dishes_category_id_fkey;
alter table if exists public.dishes drop column if exists category_id;

alter table public.dishes enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.dishes to anon, authenticated;
grant insert, update, delete on public.dishes to authenticated;

drop policy if exists "dishes read" on public.dishes;
drop policy if exists "dishes insert auth" on public.dishes;
drop policy if exists "dishes update auth" on public.dishes;
drop policy if exists "dishes delete auth" on public.dishes;

create policy "dishes read"
  on public.dishes for select
  using (visible = true or auth.role() = 'authenticated');

create policy "dishes insert auth"
  on public.dishes for insert
  to authenticated
  with check (true);

create policy "dishes update auth"
  on public.dishes for update
  to authenticated
  using (true)
  with check (true);

create policy "dishes delete auth"
  on public.dishes for delete
  to authenticated
  using (true);

insert into public.dishes (id, name_tr, name_ar, sort_order) values
  ('b1111111-1111-4111-8111-111111111101', 'Çorba', 'الشوربات', 1),
  ('b1111111-1111-4111-8111-111111111102', 'Haşlama', 'لحم مسلوق', 2),
  ('b1111111-1111-4111-8111-111111111103', 'Kelle Paça', 'شوربة رأس وأرجل الخروف', 3),
  ('b1111111-1111-4111-8111-111111111104', 'Köfte', 'كرات اللحم', 4),
  ('b1111111-1111-4111-8111-111111111105', 'Kuzu Pirzola', 'ريش لحم الضأن', 5),
  ('b1111111-1111-4111-8111-111111111106', 'Tavuk Izgara', 'دجاج على الفحم', 6),
  ('b1111111-1111-4111-8111-111111111107', 'Kebap Çeşitleri', 'تشكيلة من المشاوي والكباب', 7),
  ('b1111111-1111-4111-8111-111111111108', 'Kavurma', 'لحم مقلي بالسمن', 8),
  ('b1111111-1111-4111-8111-111111111109', 'Pilav Çeşitleri', 'تشكيلة من أطباق الأرز', 9),
  ('b1111111-1111-4111-8111-11111111110a', 'Salata Çeşitleri', 'تشكيلة من السلطات', 10),
  ('b1111111-1111-4111-8111-11111111110b', 'Baklava', 'البقلاوة', 11),
  ('b1111111-1111-4111-8111-11111111110c', 'Sütlaç', 'أرز بالحليب', 12)
on conflict (id) do update
set name_tr = excluded.name_tr,
    name_ar = excluded.name_ar,
    sort_order = excluded.sort_order;

drop table if exists public.categories cascade;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dish-images',
  'dish-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read dish images" on storage.objects;
drop policy if exists "auth insert dish images" on storage.objects;
drop policy if exists "auth update dish images" on storage.objects;
drop policy if exists "auth delete dish images" on storage.objects;

create policy "public read dish images"
  on storage.objects for select
  using (bucket_id = 'dish-images');

create policy "auth insert dish images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'dish-images');

create policy "auth update dish images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'dish-images');

create policy "auth delete dish images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'dish-images');
