-- ============ TWIN JEWELS : COMPLETE DATABASE SCRIPT ============
-- Paste ALL of this in Supabase > SQL Editor > New query > Run.
-- It first deletes any older Twin Jewels tables, so it is safe to run again (this erases old data).
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists support_messages, payments, order_items, orders, cart_items, wishlist, reviews, products, profiles, categories cascade;
drop function if exists place_order(jsonb,text,text,text,text,text,text);
drop function if exists handle_new_user();
drop function if exists is_admin();
drop policy if exists "img public read" on storage.objects;
drop policy if exists "img admin write" on storage.objects;
drop policy if exists "img admin delete" on storage.objects;

create extension if not exists pgcrypto;

create table categories(id serial primary key, name text unique not null, slug text unique not null);
create table profiles(
  id uuid primary key references auth.users on delete cascade,
  full_name text, email text, phone text, address text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz default now());
create table products(
  id bigint generated always as identity primary key,
  category_id int references categories(id),
  name text not null, description text,
  audience text not null check (audience in ('women','men','unisex')),
  price numeric(10,2) not null check (price>=0),
  stock int not null default 0 check (stock>=0),
  image_url text, instagram_url text,
  tag text,                                  -- 'trending' or 'festive' (home page sections)
  created_at timestamptz default now());
create table reviews(
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users on delete cascade,
  reviewer_name text not null, rating int not null check (rating between 1 and 5),
  comment text not null, created_at timestamptz default now());
create table wishlist(
  user_id uuid default auth.uid() references auth.users on delete cascade,
  product_id bigint references products(id) on delete cascade,
  primary key(user_id, product_id));
create table cart_items(
  user_id uuid default auth.uid() references auth.users on delete cascade,
  product_id bigint references products(id) on delete cascade,
  quantity int not null default 1 check (quantity>0),
  primary key(user_id, product_id));
create table orders(
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete set null,
  status text not null default 'Pending' check (status in ('Pending','Shipped','Delivered','Cancelled')),
  total numeric(10,2) not null, full_name text, phone text, address text, city text,
  created_at timestamptz default now());
create table order_items(
  id bigint generated always as identity primary key,
  order_id bigint references orders(id) on delete cascade,
  product_id bigint references products(id) on delete set null,
  product_name text, quantity int not null check (quantity>0),
  unit_price numeric(10,2) not null);           -- price at time of purchase
create table payments(
  id bigint generated always as identity primary key,
  order_id bigint unique references orders(id) on delete cascade,
  method text not null check (method in ('Cash on Delivery','JazzCash','Easypaisa','Card')),
  status text not null default 'Pending', reference text,
  amount numeric(10,2) not null, paid_at timestamptz default now());
create table support_messages(
  id bigint generated always as identity primary key,
  name text, email text, message text not null, created_at timestamptz default now());

-- ---------- helpers ----------
create or replace function is_admin() returns boolean language sql security definer stable as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;

-- auto-create profile on signup (admin123@twinjewels.com becomes admin)
create or replace function handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into profiles(id,full_name,email,phone,role)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, new.raw_user_meta_data->>'phone',
         case when new.email='admin123@twinjewels.com' then 'admin' else 'customer' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- checkout: validates stock, lowers stock, creates order + items + payment, clears cart (all-or-nothing)
create or replace function place_order(p_items jsonb, p_name text, p_phone text, p_address text,
  p_city text, p_method text, p_ref text) returns bigint language plpgsql security definer as $$
declare it jsonb; pr products; oid bigint; tot numeric:=0;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  insert into orders(user_id,total,full_name,phone,address,city) values(auth.uid(),0,p_name,p_phone,p_address,p_city) returning id into oid;
  for it in select * from jsonb_array_elements(p_items) loop
    select * into pr from products where id=(it->>'product_id')::bigint for update;
    if pr.id is null or pr.stock < (it->>'qty')::int then raise exception 'Sorry, % is out of stock', coalesce(pr.name,'item'); end if;
    update products set stock=stock-(it->>'qty')::int where id=pr.id;
    insert into order_items(order_id,product_id,product_name,quantity,unit_price) values(oid,pr.id,pr.name,(it->>'qty')::int,pr.price);
    tot:=tot+pr.price*(it->>'qty')::int;
  end loop;
  update orders set total=tot where id=oid;
  insert into payments(order_id,method,status,reference,amount)
    values(oid,p_method,case when p_method='Cash on Delivery' then 'Pending' else 'Paid' end,p_ref,tot);
  delete from cart_items where user_id=auth.uid();
  return oid;
end $$;

-- ---------- security (Row Level Security) ----------
alter table categories enable row level security; alter table profiles enable row level security;
alter table products enable row level security;   alter table reviews enable row level security;
alter table wishlist enable row level security;   alter table cart_items enable row level security;
alter table orders enable row level security;     alter table order_items enable row level security;
alter table payments enable row level security;   alter table support_messages enable row level security;

create policy "cat read"  on categories for select using (true);
create policy "cat admin" on categories for all using (is_admin()) with check (is_admin());
create policy "prod read"  on products for select using (true);
create policy "prod admin" on products for all using (is_admin()) with check (is_admin());
create policy "prof own read"  on profiles for select using (id=auth.uid() or is_admin());
create policy "prof own update" on profiles for update using (id=auth.uid()) with check (id=auth.uid() and role='customer' or is_admin());
create policy "rev read"   on reviews for select using (true);
create policy "rev insert" on reviews for insert with check (user_id=auth.uid());
create policy "rev admin delete" on reviews for delete using (is_admin());
create policy "wish own" on wishlist for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "cart own" on cart_items for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "ord read"   on orders for select using (user_id=auth.uid() or is_admin());
create policy "ord admin upd" on orders for update using (is_admin());
create policy "oi read" on order_items for select using (is_admin() or exists(select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
create policy "pay read" on payments for select using (is_admin() or exists(select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
create policy "msg insert" on support_messages for insert with check (true);
create policy "msg admin read" on support_messages for select using (is_admin());

-- ---------- image storage for admin uploads ----------
insert into storage.buckets(id,name,public) values('product-images','product-images',true) on conflict do nothing;
create policy "img public read" on storage.objects for select using (bucket_id='product-images');
create policy "img admin write" on storage.objects for insert with check (bucket_id='product-images' and is_admin());
create policy "img admin delete" on storage.objects for delete using (bucket_id='product-images' and is_admin());

-- ---------- default reviews (user_id is empty because they are starter examples) ----------
insert into reviews(user_id,reviewer_name,rating,comment) values
(null,'Areeba K.',5,'Ordered the medallion necklace for my sister''s birthday. Packaging was so cute and she loved it!'),
(null,'Hamza R.',5,'The two-tone kara looks premium and fits perfectly. Fast delivery to Lahore.'),
(null,'Mahnoor S.',4,'Beautiful bracelets for the price. Colour is exactly like the pictures.'),
(null,'Ali Z.',5,'Got the arrow bracelet, gets compliments every day. Will order again.'),
(null,'Sana T.',5,'Best friend gift set was perfect. Love that the owners reply so quickly on Instagram!');

-- ---------- starter data (prices are examples, change freely) ----------
insert into categories(name,slug) values('Karas','karas'),('Rings','rings'),('Bracelets','bracelets'),('Necklace','necklace');
insert into products(category_id,name,description,audience,price,stock,image_url) values
((select id from categories where slug='karas'),'Golden ID Kara','Stainless steel gold-plated link kara with a smooth engravable plate.','unisex',2500,12,'images/kara-gold-id.jpg'),
((select id from categories where slug='karas'),'Two-Tone Jubilee Kara','Black and silver steel link kara with crystal detail and a secure fold clasp.','men',3200,8,'images/kara-two-tone.jpg'),
((select id from categories where slug='bracelets'),'Black Clover Bracelet','Gold-tone clover links set with tiny black stones. Elegant for evenings and weddings.','women',3800,10,'images/bracelet-black-clover.jpg'),
((select id from categories where slug='bracelets'),'Arrow Hematite Bracelet','Adjustable cord bracelet with polished arrow-shaped hematite beads.','men',1800,15,'images/bracelet-arrow.jpg'),
((select id from categories where slug='bracelets'),'Braided Leather Bracelet','Hand-braided brown leather with an adjustable knot closure.','unisex',1200,20,'images/bracelet-braided.jpg'),
((select id from categories where slug='bracelets'),'Studded Suede Bracelet','Brown suede strap with golden studs, layered with braided leather.','unisex',1500,0,'images/bracelet-studded.jpg'),
((select id from categories where slug='bracelets'),'Crystal Bridal Bracelet','Sparkling circle-link crystal bracelet for brides and bridesmaids.','women',4500,6,'images/bracelet-bridal.jpg'),
((select id from categories where slug='bracelets'),'Silver Chain Bracelet','Chunky silver-tone chain bracelet that pairs perfectly with a watch.','men',2200,9,'images/hero-unisex.jpg'),
((select id from categories where slug='necklace'),'Golden Medallion Necklace','Fine gold chain with an engraved round medallion pendant. Comes in a gift box.','women',3500,14,'images/necklace-medallion.jpg'),
((select id from categories where slug='necklace'),'Heart Silver Necklace','Delicate silver chain with an open heart pendant.','women',2800,11,'images/necklace-heart.jpg'),
((select id from categories where slug='necklace'),'Layered Gold Chains','Herringbone and fine chain duo, ready to layer.','women',3000,7,'images/hero-women.jpg');


-- ---------- your product photos (names/prices are placeholders: edit them in the admin dashboard) ----------

-- Karas: kara1.jpg ... kara10.jpg
insert into products(category_id,name,description,audience,price,stock,image_url,instagram_url)
select (select id from categories where slug='karas'),'Kara Style '||n,'Durable steel kara with a premium shine.','unisex',2500,10,'images/kara'||n||'.jpg','https://www.instagram.com/zubiya__manzoor/' from generate_series(1,10) n;
-- Rings: ring1.jpg ... ring12.jpg
insert into products(category_id,name,description,audience,price,stock,image_url,instagram_url)
select (select id from categories where slug='rings'),'Ring Style '||n,'Elegant ring, a perfect gift.','women',1500,10,'images/ring'||n||'.jpg','https://www.instagram.com/zubiya__manzoor/' from generate_series(1,12) n;
-- Bracelets: brac3, brac4, brac7, brac8 (the other brac files are already in your shop)
insert into products(category_id,name,description,audience,price,stock,image_url,instagram_url)
select (select id from categories where slug='bracelets'),'Bracelet Style '||n,'Stylish bracelet for everyday wear.','unisex',1800,10,'images/brac'||n||'.jpg','https://www.instagram.com/zubiya__manzoor/' from unnest(array[3,4,7,8]) n;
-- Necklaces: neck1, neck3, neck4, neck5, neck6
insert into products(category_id,name,description,audience,price,stock,image_url,instagram_url)
select (select id from categories where slug='necklace'),'Necklace Style '||n,'Delicate necklace that goes with everything.','women',2800,10,'images/neck'||n||'.jpg','https://www.instagram.com/zubiya__manzoor/' from unnest(array[1,3,4,5,6]) n;
-- Trending: trending1.jpg ... trending7.jpg (placed under Bracelets until you tell me their real types)
insert into products(category_id,name,description,audience,price,stock,image_url,tag,instagram_url)
select (select id from categories where slug='bracelets'),'Trending Pick '||n,'One of our most loved designs right now.','unisex',2000,10,'images/trending'||n||'.jpg','trending','https://www.instagram.com/zubiya__manzoor/' from generate_series(1,7) n;
-- Festive: fest1 ... fest4
insert into products(category_id,name,description,audience,price,stock,image_url,tag,instagram_url)
select (select id from categories where slug='necklace'),'Festive Collection '||n,'Festive-season jewellery for celebrations.','women',3500,10,'images/fest'||n||'.jpg','festive','https://www.instagram.com/zubiya__manzoor/' from generate_series(1,4) n;