import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function parseItems(text) {
  if (!text) return [];
  let raw = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/,'').trim();
  const start = raw.indexOf('[');
  const end = raw.lastIndexOf(']');
  if (start >= 0 && end > start) raw = raw.slice(start, end + 1);
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) {
      return arr.slice(0, 3).map((x) => ({
        title: String(x.title || x.建议 || '排查建议').slice(0, 40),
        detail: String(x.detail || x.说明 || '').slice(0, 120),
      })).filter((x) => x.detail);
    }
  } catch {}
  // 兜底：按行拆，保证页面仍有三条可读内容
  return raw.split(/\n+/).map((line) => line.replace(/^[-*\d.、\s]+/, '').trim()).filter(Boolean).slice(0, 3).map((line) => {
    const [title, ...rest] = line.split(/：|:|，/);
    return { title: title.slice(0, 40), detail: (rest.join('，') || title).slice(0, 120) };
  });
}

export async function POST(req) {
  try {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return NextResponse.json({ error: '请先登录' }, { status: 401 });

    const { repairId } = await req.json();
    if (!repairId) return NextResponse.json({ error: '缺少报修编号' }, { status: 400 });

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } }
    );

    const { data: repair, error } = await supabase.from('repairs').select('id, device, description, ai_suggestions').eq('id', repairId).maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (!repair) return NextResponse.json({ error: '无权访问这条报修' }, { status: 403 });

    const resp = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.POLLINATIONS_MODEL || 'openai',
        temperature: 0.4,
        messages: [
          { role: 'system', content: '你是办公设备报修顾问，只给出安全、普通人可执行的排查步骤，不指导带电拆机、不触碰燃气和高压部件；需要专业维修时明确提醒联系维修人员。' },
          { role: 'user', content: `设备：${repair.device}\n故障描述：${repair.description}\n\n请给出 3 条排查建议，从最简单安全的开始。每条包含 title（不超过 12 字）和 detail（不超过 60 字）。只输出 JSON 数组，不要输出其他文字：\n[{"title":"...","detail":"..."}]` },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!resp.ok) {
      const detail = (await resp.text()).slice(0, 160);
      return NextResponse.json({ error: `AI 服务暂时不可用（${resp.status}）${detail}` }, { status: 502 });
    }
    const json = await resp.json();
    const content = json.choices?.[0]?.message?.content || '';
    const items = parseItems(content);
    if (items.length === 0) return NextResponse.json({ error: 'AI 没有返回有效建议，请稍后重试' }, { status: 502 });

    const { error: saveError } = await supabase.from('repairs').update({ ai_suggestions: items, updated_at: new Date().toISOString() }).eq('id', repair.id);
    if (saveError) {
      return NextResponse.json({ error: `建议已生成但保存失败：${saveError.message}`, items }, { status: 500 });
    }

    return NextResponse.json({ items });
  } catch (e) {
    return NextResponse.json({ error: e.message || '生成失败，请稍后重试' }, { status: 500 });
  }
}
