import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "资金追踪 · Bloom Protocol",
  description: "每一笔 MON 从捐赠到落地，全程链上可见。",
};

export default function TrackerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
