import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard · Bloom Protocol",
  description: "Dashboard：协议实时统计、你的治理权益、待投提案与全部功能入口。",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
