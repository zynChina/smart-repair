# 智能报修小助手（smart-repair）

两人协作课程项目：登录后提交报修、查看列表与详情、修改处理状态、按状态筛选，并在详情页获取 AI 排查建议。

- A：页面与上线
- B：数据与 AI

技术栈：Next.js + Tailwind CSS + Supabase + Vercel。
\nA 负责：页面结构、报修表单、列表与详情、状态按钮、部署上线。
\nB 负责：Supabase 建表与权限、登录与同组共享、AI 生成与建议保存。
\nB 负责：Supabase 建表与权限、登录与同组共享、AI 生成与建议保存。

## 最小框架
- Next.js 14/15 App Router + Tailwind CSS，页面在 `app/`。
- 当前只有示例数据，明确标注“尚未接数据库、未接 AI”。
- 运行：`npm install && npm run dev`。

## 数据与登录
1. 在 Supabase SQL Editor 执行 `supabase/schema.sql`。
2. `.env.local` 填 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY`（只用 anon，不用 service_role）。
3. 两个测试账号的 `app_metadata.group_id` 必须相同（group-01），同组才能互看。

## AI 建议
`POST /api/suggest` 接收 `{ repairId }`，用登录用户 token 读这条报修，再调用 Pollinations 的 OpenAI 兼容接口生成 3 条建议，写回 `repairs.ai_suggestions`。
接口不信任前端传入的 group_id，权限完全交给 Supabase RLS；未登录 401，无权访问 403。
