import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "花信 · Bloom Protocol",
  description:
    "花信：限量 NFT，每一枚都是一次真实的捐赠；金葵，仅授予对公益与社区做出卓越贡献的人。",
};

export default function CertificatesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
