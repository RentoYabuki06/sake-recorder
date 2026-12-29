-- ほかのアプリと同じSupabaseプロジェクトに同居できるよう、名前はすべて sake で始める

-- 飲んだお酒の記録
create table public.sake_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  category text not null check (
    category in ('sake', 'wine', 'whisky', 'gin', 'shochu', 'beer', 'liqueur', 'other')
  ),
  subtype text,
  producer text,
  region text,
  country text,
  vintage text,
  abv numeric(4, 1) check (abv between 0 and 100),
  description text,
  rating smallint check (rating between 1 and 5),
  comment text check (char_length(comment) <= 4000),
  drank_on date not null,
  place_name text,
  place_lat double precision check (place_lat between -90 and 90),
  place_lng double precision check (place_lng between -180 and 180),
  origin_lat double precision check (origin_lat between -90 and 90),
  origin_lng double precision check (origin_lng between -180 and 180),
  photo_path text,
  created_at timestamptz not null default now()
);

create index sake_logs_user_date_idx on public.sake_logs (user_id, drank_on desc);

-- 週ごとのおすすめ
create table public.sake_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  summary text not null,
  items jsonb not null,
  created_at timestamptz not null default now()
);

create index sake_recommendations_user_created_idx on public.sake_recommendations (user_id, created_at desc);

-- おすすめ通知の送り先
create table public.sake_push_subscriptions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null check (endpoint like 'https://%'),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

alter table public.sake_logs enable row level security;
alter table public.sake_recommendations enable row level security;
alter table public.sake_push_subscriptions enable row level security;

create policy "sake: own logs" on public.sake_logs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- おすすめの書き込みはサーバー(secret key)だけが行う
create policy "sake: read own sake_recommendations" on public.sake_recommendations for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "sake: own push subscriptions" on public.sake_push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.sake_logs, public.sake_recommendations, public.sake_push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.sake_logs to authenticated;
grant select on public.sake_recommendations to authenticated;
grant select, insert, update, delete on public.sake_push_subscriptions to authenticated;
grant all on public.sake_logs, public.sake_recommendations, public.sake_push_subscriptions to service_role;

-- ラベル写真(非公開)。パスは {user_id}/{ファイル名}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sake-labels', 'sake-labels', false, 5242880, array['image/jpeg']);

create policy "sake: read own photos" on storage.objects for select to authenticated
  using (bucket_id = 'sake-labels' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sake: upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'sake-labels' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sake: delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'sake-labels' and (storage.foldername(name))[1] = (select auth.uid())::text);
