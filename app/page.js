export default function HomePage() {
  const demo = [
    { id: 'demo-1', device: '打印机', office: '3F 东区', status: '待处理', desc: '发送打印任务后没有反应', name: '示例同学' },
    { id: 'demo-2', device: '空调', office: '2F 会议室', status: '处理中', desc: '制冷很慢，出风口有异响', name: '示例同学' },
  ];
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <p className="text-xs font-medium tracking-widest text-[#b42318]">SMART REPAIR · 框架预览</p>
      <h1 className="mt-1 text-3xl font-bold">智能报修小助手</h1>
      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">当前是示例数据，仅用于检查页面结构；登录、数据库和 AI 尚未接入。</p>
      <section className="mt-6 space-y-3">
        {demo.map((row) => (
          <div key={row.id} className="card p-4">
            <div className="flex items-center gap-2">
              <span className="tag bg-black/5">{row.status}</span>
              <span className="font-medium">{row.device}</span>
              <span className="text-sm text-black/45">· {row.office}</span>
            </div>
            <p className="mt-2 text-sm text-black/70">{row.desc}</p>
            <p className="mt-2 text-xs text-black/40">报修人：{row.name}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
