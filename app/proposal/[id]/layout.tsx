import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "提案详情 · Bloom Protocol",
  description: "阅读提案、表达态度，投出你的一票。",
};

export default function ProposalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
