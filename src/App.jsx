create table profiles(id uuid primary key references auth.users on delete cascade, username text unique not null, role text not null default 'customer');
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,username) values(new.id,coalesce(new.raw_user_meta_data->>'username',split_part(new.email,'@',1))); return new; end$$;
create trigger on_signup after insert on auth.users for each row execute function handle_new_user();
create function is_owner() returns boolean language sql security definer stable set search_path=public as $$select exists(select 1 from profiles where id=auth.uid() and role='owner')$$;

create table products(id uuid primary key default gen_random_uuid(), title text not null, description text default '', category text default 'Aged', price_cents int not null check(price_cents>0), icon_url text, created_at timestamptz default now());
create table stock(id uuid primary key default gen_random_uuid(), product_id uuid references products on delete cascade, credential text not null, status text not null default 'available', order_id uuid, created_at timestamptz default now());
create table orders(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users, product_id uuid references products on delete set null, product_title text, amount_cents int, stripe_session_id text unique, credential text, created_at timestamptz default now());
create table tickets(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users default auth.uid(), subject text not null, order_id uuid, status text default 'open', created_at timestamptz default now());
create table ticket_messages(id uuid primary key default gen_random_uuid(), ticket_id uuid references tickets on delete cascade, author_id uuid, is_staff boolean default false, body text not null, created_at timestamptz default now());
create table reviews(id uuid primary key default gen_random_uuid(), user_id uuid default auth.uid(), order_id uuid unique references orders, username text, rating int check(rating between 1 and 5), body text not null, created_at timestamptz default now());

create view products_public as select p.*, (select count(*) from stock s where s.product_id=p.id and s.status='available')::int as stock_count from products p;
grant select on products_public to anon, authenticated;

create function set_order_title() returns trigger language plpgsql as $$begin select title into new.product_title from products where id=new.product_id; return new; end$$;
create trigger t_order_title before insert on orders for each row execute function set_order_title();
create function msg_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin new.author_id:=auth.uid(); new.is_staff:=is_owner();
 update tickets set status=case when new.is_staff then 'replied' else 'open' end where id=new.ticket_id; return new; end$$;
create trigger t_msg before insert on ticket_messages for each row execute function msg_guard();
create function review_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin select username into new.username from profiles where id=auth.uid(); return new; end$$;
create trigger t_review before insert on reviews for each row execute function review_guard();

create function fulfill_order(p_session text,p_user uuid,p_product uuid,p_amount int) returns uuid language plpgsql security definer set search_path=public as $$
declare s stock%rowtype; oid uuid;
begin
 select id into oid from orders where stripe_session_id=p_session; if found then return oid; end if;
 select * into s from stock where product_id=p_product and status='available' order by created_at limit 1 for update skip locked;
 if not found then return null; end if;
 insert into orders(user_id,product_id,amount_cents,stripe_session_id,credential) values(p_user,p_product,p_amount,p_session,s.credential) returning id into oid;
 update stock set status='sold',order_id=oid where id=s.id;
 return oid;
end$$;
revoke execute on function fulfill_order from public,anon,authenticated;
grant execute on function fulfill_order to service_role;

alter table profiles enable row level security; alter table products enable row level security; alter table stock enable row level security;
alter table orders enable row level security; alter table tickets enable row level security; alter table ticket_messages enable row level security; alter table reviews enable row level security;
create policy p_self on profiles for select using(id=auth.uid() or is_owner());
create policy pr_read on products for select using(true);
create policy pr_admin on products for all using(is_owner()) with check(is_owner());
create policy st_admin on stock for all using(is_owner()) with check(is_owner());
create policy o_read on orders for select using(user_id=auth.uid() or is_owner());
create policy t_read on tickets for select using(user_id=auth.uid() or is_owner());
create policy t_ins on tickets for insert with check(user_id=auth.uid());
create policy t_upd on tickets for update using(is_owner());
create policy m_read on ticket_messages for select using(is_owner() or exists(select 1 from tickets t where t.id=ticket_id and t.user_id=auth.uid()));
create policy m_ins on ticket_messages for insert with check(is_owner() or exists(select 1 from tickets t where t.id=ticket_id and t.user_id=auth.uid() and t.status<>'closed'));
create policy r_read on reviews for select using(true);
create policy r_ins on reviews for insert with check(user_id=auth.uid() and exists(select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
alter publication supabase_realtime add table ticket_messages;

-- Data API permissions (RLS above still controls who can do what)
grant usage on schema public to anon, authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
grant select on reviews to anon;
grant select on products_public to anon, authenticated;
