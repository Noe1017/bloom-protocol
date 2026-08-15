import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "提案广场 · Bloom Protocol",
  description: "社区提案广场：每一笔公益资金的去向，由 DAO 社区投票决定。",
};

export default function ExploreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
