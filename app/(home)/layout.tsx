import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "国库 · Bloom Protocol",
  description:
    "社区决策 · 代码执行 · AI 护航 · 链上记录。在 Monad，看见 Crypto 的力量。",
};

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
