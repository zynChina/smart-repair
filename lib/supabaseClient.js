'use client';
import { createClient } from '@supabase/supabase-js';

let client = null;

export function getSupabase() {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: true, autoRefreshToken: true } }
    );
  }
  return client;
}

export const STATUS_MAP = {
  pending: { label: '待处理', cls: 'bg-amber-100 text-amber-800' },
  processing: { label: '处理中', cls: 'bg-sky-100 text-sky-800' },
  done: { label: '已完成', cls: 'bg-emerald-100 text-emerald-800' },
};

export function groupOf(user) {
  return user?.app_metadata?.group_id || 'group-01';
}
