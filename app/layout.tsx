import type { Metadata } from "next";
import localFont from "next/font/local";
import { ArrowUpRight } from "lucide-react";
import { Web3Provider } from "@/lib/web3-provider";
import { Header } from "@/components/layout/header";
import { AgentWidget } from "@/components/agent/agent-widget";
import { CursorTrail } from "@/components/effects/cursor-trail";
import { CONTRACTS } from "@/lib/contracts";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});
const smileySans = localFont({
  src: "./fonts/SmileySans.woff2",
  variable: "--font-smiley",
  weight: "400 900",
});

// 注意：favicon 不再在全局 metadata 中指定，
// 而是由各路由段的 icon.svg 文件约定提供（app/icon.svg 为根，
// app/explore/icon.svg 等为各功能页专属），浏览器标签图标随页面切换同步。
export const metadata: Metadata = {
  title: "Bloom Protocol · 链上公益协议",
  description:
    "在 Monad，看见 Crypto 的力量。因为看见，所以发生。— 社区决策 · 代码执行 · AI 护航 · 链上记录，由 DAO 治理、Monad 保障的链上公益协议。",
};

function shortAddr(addr: string) {
  return `${addr.slice(0, 8)}…${addr.slice(-6)}`;
}

function Footer() {
  return (
    <footer className="border-t border-white/[0.06] mt-24">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <img src="/logo/bloom-logo.svg" alt="Bloom Protocol" width={28} height={28} className="w-7 h-7 rounded-lg select-none" />
              <span className="font-semibold tracking-tight">Bloom Protocol</span>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              在 Monad，看见 Crypto 的力量。因为看见，所以发生。
              <br />
              社区决策 · 代码执行 · AI 护航 · 链上记录
              <br />
              Monad Testnet · Chain ID 10143
            </p>
          </div>
          <div>
            <h4 className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-3">
              智能合约
            </h4>
            <ul className="space-y-2 text-xs font-mono text-zinc-400">
              <li>
                <a
                  href="https://testnet.monadexplorer.com/address/0xf47813E5C56F233C878765c1aFc8BdFA444E3B69"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-300 transition-colors"
                >
                  BloomToken <span className="text-zinc-600">{shortAddr(CONTRACTS.bloomToken.address)}</span>
                </a>
              </li>
              <li>
                <a
                  href="https://testnet.monadexplorer.com/address/0x076A41451B988d7d2ab64C7624CC5dB3901d365C"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-300 transition-colors"
                >
                  Treasury <span className="text-zinc-600">{shortAddr(CONTRACTS.treasury.address)}</span>
                </a>
              </li>
              <li>
                <a
                  href="https://testnet.monadexplorer.com/address/0x90bbc1e6ff69462257453ee58d02e607db699032"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-300 transition-colors"
                >
                  ProposalManager <span className="text-zinc-600">{shortAddr(CONTRACTS.proposalManager.address)}</span>
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-3">
              开源
            </h4>
            <a
              href="https://github.com/Noe1017/bloom-protocol"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-zinc-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1"
            >
              github.com/Noe1017/bloom-protocol
              <ArrowUpRight className="w-3 h-3" strokeWidth={2.2} />
            </a>
          </div>
        </div>
        <div className="border-t border-white/[0.05] mt-8 pt-6 text-[11px] text-zinc-600">
          Built on Monad · 2026 Monad Blitz Beijing
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${smileySans.variable} antialiased bg-[#050607] text-zinc-100 min-h-screen`}
      >
        <div className="fixed inset-0 bg-aurora pointer-events-none" />
        <div className="fixed inset-0 bg-grid pointer-events-none" />
        {/* 光标彗星扫尾特效（全局，跟随鼠标移动撒光点粒子） */}
        <CursorTrail />
        <div className="relative">
          <Web3Provider>
            <Header />
            {/* 移动端底部导航留白 */}
            <main className="min-h-[70vh] pb-20 sm:pb-0">{children}</main>
            <Footer />
            {/* 小葵 —— 左下角 AI 助手浮窗（全局） */}
            <AgentWidget />
          </Web3Provider>
        </div>
      </body>
    </html>
  );
}
