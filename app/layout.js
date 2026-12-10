import './globals.css';

export const metadata = {
  title: '智能报修小助手',
  description: '两人协作开发的办公报修网站：提交、派单、状态跟踪与 AI 排查建议。',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
