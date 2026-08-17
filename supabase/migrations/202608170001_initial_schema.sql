create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  meal_type text not null check (meal_type in ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  ingredients_input text not null check (char_length(ingredients_input) between 1 and 1000),
  content jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists recipes_user_created_at_idx
  on public.recipes (user_id, created_at desc);

alter table public.recipes enable row level security;

create policy "Users can read their own recipes"
  on public.recipes for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can delete their own recipes"
  on public.recipes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.daily_recipe_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (timezone('utc', now()))::date,
  generation_count integer not null default 0 check (generation_count >= 0),
  primary key (user_id, usage_date)
);

alter table public.daily_recipe_usage enable row level security;

create or replace function public.consume_daily_recipe_quota(
  target_user_id uuid,
  quota_limit integer default 10
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_count integer;
begin
  insert into public.daily_recipe_usage (user_id, usage_date, generation_count)
  values (target_user_id, (timezone('utc', now()))::date, 1)
  on conflict (user_id, usage_date) do update
    set generation_count = public.daily_recipe_usage.generation_count + 1
    where public.daily_recipe_usage.generation_count < quota_limit
  returning generation_count into updated_count;

  if updated_count is null then
    return jsonb_build_object('allowed', false, 'remaining', 0);
  end if;

  return jsonb_build_object(
    'allowed', true,
    'remaining', greatest(quota_limit - updated_count, 0)
  );
end;
$$;

revoke all on function public.consume_daily_recipe_quota(uuid, integer) from public;
grant execute on function public.consume_daily_recipe_quota(uuid, integer) to service_role;
