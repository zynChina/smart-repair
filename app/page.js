'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getSupabase, STATUS_MAP, groupOf } from '../lib/supabaseClient';

const EMPTY_FORM = { test_name: '', office: '', device: '', description: '' };

export default function HomePage() {
  const supabase = getSupabase();
  const [session, setSession] = useState(null);
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('repairs').select('*').order('created_at', { ascending: false });
    if (error) setError(error.message);
    else { setRows(data || []); setError(''); }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) load();
      else setLoading(false);
    });
    const sub = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) load();
    });
    return () => sub.data.subscription.unsubscribe();
  }, [supabase, load]);

  const counts = useMemo(() => ({
    all: rows.length,
    pending: rows.filter((r) => r.status === 'pending').length,
    processing: rows.filter((r) => r.status === 'processing').length,
    done: rows.filter((r) => r.status === 'done').length,
  }), [rows]);

  const visible = filter === 'all' ? rows : rows.filter((r) => r.status === filter);

  async function createRepair(e) {
    e.preventDefault();
    setFormError('');
    if (!form.test_name.trim() || !form.office.trim() || !form.device.trim() || !form.description.trim()) {
      setFormError('测试姓名、办公区、设备、故障描述都要填写');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('repairs').insert({
      ...form,
      status: 'pending',
      group_id: groupOf(session.user),
    });
    setSaving(false);
    if (error) { setFormError(error.message); return; }
    setForm(EMPTY_FORM);
    setShowForm(false);
    load();
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <div className="card p-8 text-center">
          <p className="text-xs font-medium tracking-widest text-[#b42318]">SMART REPAIR</p>
          <h1 className="mt-2 text-2xl font-bold">智能报修小助手</h1>
          <p className="mt-3 text-sm text-black/55">登录后才能提交、查看和处理本组报修。未登录无法读写任何数据。</p>
          <Link href="/login" className="btn-primary mt-6">去登录</Link>
        </div>
      </main>
    );
  }

  const userLabel = session.user.user_metadata?.display_name || session.user.email;

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest text-[#b42318]">SMART REPAIR · GROUP 01</p>
          <h1 className="mt-1 text-3xl font-bold">智能报修小助手</h1>
          <p className="mt-1 text-sm text-black/55">同组两人共享一份报修清单，状态改动刷新后仍然保留。</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-full bg-white px-3 py-1.5 shadow-sm">当前：{userLabel}</span>
          <button onClick={logout} className="btn-ghost">退出登录</button>
        </div>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ['全部', counts.all, 'all', 'bg-white'],
          ['待处理', counts.pending, 'pending', 'bg-amber-50'],
          ['处理中', counts.processing, 'processing', 'bg-sky-50'],
          ['已完成', counts.done, 'done', 'bg-emerald-50'],
        ].map(([label, value, key, bg]) => (
          <button key={key} onClick={() => setFilter(key)} className={`card ${bg} p-4 text-left ${filter === key ? 'ring-2 ring-[#b42318]/30' : ''}`}>
            <p className="text-xs text-black/50">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </button>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {['all', 'pending', 'processing', 'done'].map((key) => (
            <button key={key} onClick={() => setFilter(key)} className={`btn ${filter === key ? 'bg-[#1f2937] text-white' : 'border border-black/10 bg-white'}`}>
              {key === 'all' ? '全部' : STATUS_MAP[key].label}
            </button>
          ))}
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>{showForm ? '收起表单' : '+ 提交报修'}</button>
      </div>

      {showForm && (
        <form onSubmit={createRepair} className="card mt-4 grid gap-3 p-5 sm:grid-cols-2">
          <div><label className="mb-1 block text-sm">测试姓名</label><input className="input" value={form.test_name} onChange={(e) => setForm({ ...form, test_name: e.target.value })} placeholder="例如：林同学" /></div>
          <div><label className="mb-1 block text-sm">办公区</label><input className="input" value={form.office} onChange={(e) => setForm({ ...form, office: e.target.value })} placeholder="例如：3F 东区" /></div>
          <div><label className="mb-1 block text-sm">设备</label><input className="input" value={form.device} onChange={(e) => setForm({ ...form, device: e.target.value })} placeholder="例如：打印机 / 空调 / 投影仪" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-sm">故障描述</label><textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="发送打印任务后没有反应，面板灯一直闪红" /></div>
          {formError && <p className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>取消</button><button className="btn-primary" disabled={saving}>{saving ? '保存中…' : '保存报修'}</button></div>
        </form>
      )}

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <section className="mt-6 space-y-3">
        {loading ? <p className="text-sm text-black/45">加载中…</p> : visible.length === 0 ? (
          <div className="card p-8 text-center text-sm text-black/45">这个筛选下还没有报修，换个状态或提交一条。</div>
        ) : visible.map((row) => (
          <Link key={row.id} href={`/repairs/${row.id}`} className="card block p-4 hover:border-[#b42318]/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`tag ${STATUS_MAP[row.status]?.cls}`}>{STATUS_MAP[row.status]?.label}</span>
                <span className="font-medium">{row.device}</span>
                <span className="text-sm text-black/45">· {row.office}</span>
              </div>
              <span className="text-xs text-black/40">{new Date(row.created_at).toLocaleString('zh-CN', { hour12: false })}</span>
            </div>
            <p className="mt-2 line-clamp-2 text-sm text-black/70">{row.description}</p>
            <p className="mt-2 text-xs text-black/40">报修人：{row.test_name}　{row.ai_suggestions?.length ? `已有 ${row.ai_suggestions.length} 条 AI 建议` : '暂无 AI 建议'}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
