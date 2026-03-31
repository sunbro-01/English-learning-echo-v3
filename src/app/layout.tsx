import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Echo Diary 回响日记",
  description: "一个面向日常表达练习的 AI 英语学习网页。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
