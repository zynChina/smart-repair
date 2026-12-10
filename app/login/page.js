'use client';
import { useState } from 'react';
import Link from 'next/link';
import { getSupabase } from '../../lib/supabaseClient';

export default function LoginPage() {
  const supabase = getSupabase();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    window.location.href = '/';
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="card p-8">
        <p className="text-xs font-medium tracking-widest text-[#b42318]">SMART REPAIR</p>
        <h1 className="mt-2 text-2xl font-bold">登录智能报修小助手</h1>
        <p className="mt-2 text-sm text-black/55">使用老师提供的同组测试账号登录，两人看到同一份报修数据。</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm text-black/70">邮箱</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </div>
          <div>
            <label className="mb-1 block text-sm text-black/70">密码</label>
            <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? '登录中…' : '登录'}</button>
        </form>
        <p className="mt-4 text-center text-xs text-black/45"><Link href="/" className="underline">返回首页</Link></p>
      </div>
    </main>
  );
}
