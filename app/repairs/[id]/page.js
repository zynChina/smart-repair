'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getSupabase, STATUS_MAP } from '../../../lib/supabaseClient';

export default function RepairDetailPage() {
  const { id } = useParams();
  const supabase = getSupabase();
  const [session, setSession] = useState(null);
  const [row, setRow] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('repairs').select('*').eq('id', id).maybeSingle();
    if (error) setError(error.message);
    else if (!data) setError('这条报修不存在，或你没有权限查看');
    else setRow(data);
    setLoading(false);
  }, [id, supabase]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) load();
      else { setLoading(false); setError('请先登录'); }
    });
  }, [supabase, load]);

  async function setStatus(status) {
    setUpdating(true);
    const { error } = await supabase.from('repairs').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    setUpdating(false);
    if (error) setError(error.message);
    else load();
  }

  async function generateSuggestions() {
    setAiError('');
    setAiBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ repairId: id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '生成失败');
      setRow((prev) => ({ ...prev, ai_suggestions: json.items }));
    } catch (e) {
      setAiError(e.message || '暂时无法获取建议，请稍后重试');
    } finally {
      setAiBusy(false);
    }
  }

  if (!session) {
    return <main className="mx-auto max-w-lg px-6 py-20 text-center"><div className="card p-8"><p className="text-sm text-black/60">请先登录再查看报修。</p><Link href="/login" className="btn-primary mt-4">去登录</Link></div></main>;
  }

  if (loading) return <main className="mx-auto max-w-3xl px-6 py-16 text-sm text-black/45">加载中…</main>;
  if (error || !row) {
    return <main className="mx-auto max-w-3xl px-6 py-16"><div className="card p-8"><p className="text-sm text-red-700">{error || '报修不存在'}</p><Link href="/" className="btn-ghost mt-4">返回列表</Link></div></main>;
  }

  const items = row.ai_suggestions || [];

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-black/50 hover:text-[#b42318]">← 返回报修列表</Link>
        <span className={`tag ${STATUS_MAP[row.status]?.cls}`}>{STATUS_MAP[row.status]?.label}</span>
      </div>

      <section className="card mt-4 p-6">
        <h1 className="text-2xl font-bold">{row.device}</h1>
        <p className="mt-1 text-sm text-black/50">{row.office} · 报修人 {row.test_name}</p>
        <p className="mt-4 whitespace-pre-wrap text-black/75">{row.description}</p>
        <p className="mt-4 text-xs text-black/40">提交时间：{new Date(row.created_at).toLocaleString('zh-CN', { hour12: false })}</p>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
          <span className="mr-1 text-sm text-black/50">改状态：</span>
          {['pending', 'processing', 'done'].map((key) => (
            <button key={key} disabled={updating || row.status === key} onClick={() => setStatus(key)} className={`btn ${row.status === key ? 'bg-[#1f2937] text-white' : 'border border-black/10 bg-white hover:bg-black/5'}`}>
              {STATUS_MAP[key].label}
            </button>
          ))}
        </div>
      </section>

      <section className="card mt-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">AI 排查建议</h2>
            <p className="mt-1 text-sm text-black/50">根据这条报修的设备和故障描述生成，建议仅供参考，不指导带电拆机。</p>
          </div>
          <button onClick={generateSuggestions} disabled={aiBusy} className="btn-primary">{aiBusy ? '正在生成…' : items.length ? '重新生成' : '获取排查建议'}</button>
        </div>
        {aiError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{aiError}（原报修和已有建议已保留，可稍后重试）</p>}
        {items.length > 0 ? (
          <ol className="mt-5 space-y-3">
            {items.map((item, index) => (
              <li key={index} className="rounded-xl bg-black/[0.02] p-4">
                <p className="font-medium">{index + 1}. {item.title}</p>
                <p className="mt-1 text-sm text-black/65">{item.detail}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-5 text-sm text-black/40">还没有建议，点右上角按钮生成。</p>
        )}
        <p className="mt-4 text-xs text-black/35">建议已跟随报修保存，刷新或同组另一账号打开同一单仍能看到。</p>
      </section>
    </main>
  );
}
