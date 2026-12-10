-- 智能报修小助手：数据表、权限与同组隔离
-- 在 Supabase SQL Editor 中整段执行；执行前确认是本练习项目。

create extension if not exists pgcrypto;

create table if not exists public.repairs (
  id uuid primary key default gen_random_uuid(),
  group_id text not null,
  test_name text not null,
  office text not null,
  device text not null,
  description text not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'done')),
  ai_suggestions jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_repairs_group_created on public.repairs (group_id, created_at desc);

-- 开启行级安全：未登录角色（anon）没有表权限，登录用户也只能访问本组数据
alter table public.repairs enable row level security;

drop policy if exists repairs_same_group on public.repairs;
create policy repairs_same_group on public.repairs
  for all
  to authenticated
  using (group_id = (auth.jwt() -> 'app_metadata' ->> 'group_id'))
  with check (group_id = (auth.jwt() -> 'app_metadata' ->> 'group_id'));

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.repairs to authenticated;

-- 说明：
-- 1) group_id 由登录用户的 app_metadata.group_id 决定，两个测试账号都设为 group-01，才能互相看到报修。
-- 2) anon 角色不授权，未登录时连查询都会被拒绝。
-- 3) 不关闭 RLS，也不用 service_role 给前端使用。
