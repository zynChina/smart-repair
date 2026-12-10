# AI 功能约定卡（ai-agreement）

## 学生确认的效果
1. 必须先登录，并打开一条已经保存、自己有权查看的报修。
2. 点击“获取排查建议”后，根据这条报修的设备和故障描述，生成 3 条相关、通俗、适合普通人安全检查的建议。
3. 生成中按钮显示“正在生成…”，不能重复点击。
4. 建议跟随这条报修保存；刷新页面，或同组另一位同学打开同一单，仍能看到。
5. 生成失败时提示“暂时无法获取，可稍后重试”，原报修和已有建议不能消失；若建议已生成但保存失败，要明确提示没有保存成功。
6. 建议只作参考，不指导带电拆机等危险操作；需要专业维修时明确提示。

## 打印机例子
设备：3F 东区打印机；故障：发送打印任务后没有反应，面板灯一直闪红。
期望：先查纸张/卡纸与电源，再查队列与驱动，最后提示联系维修，不要求拆机。

## 供开发助理读取（技术细节，学生不用填）
- 页面：`app/repairs/[id]/page.js` 详情页右侧区块，按钮调用 `POST /api/suggest`。
- 入参：`{ "repairId": "<uuid>" }`；请求头带 Supabase 登录用户的 `Authorization: Bearer <access_token>`。
- 服务端：`app/api/suggest/route.js` 用用户 token 建 Supabase 客户端，先按 RLS 读取该报修；再调用 Pollinations `https://text.pollinations.ai/openai`，要求返回 JSON 数组 `[{title, detail}]`，最多 3 条。
- 保存：写回 `repairs.ai_suggestions`（jsonb），`updated_at` 同步更新；失败返回 500 并保留原数据。
- 权限：接口不信任前端传入的 group_id，只依赖 JWT 的 `app_metadata.group_id` 与 RLS；未登录返回 401，无权访问返回 403。
- 安全：不在浏览器暴露任何服务密钥；AI 提示词明确禁止带电拆机、燃气和高压操作。
