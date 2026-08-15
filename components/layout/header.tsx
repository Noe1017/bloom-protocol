"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { Landmark, LayoutDashboard, LayoutGrid, Route, Sparkles } from "lucide-react";

const MONAD_CHAIN_ID = 10143;

// 每页身份色与 app/*/icon.svg 的 favicon 瓦片色一致：
// Dashboard rose / 国库 emerald / 提案广场 indigo / 花信 amber / 资金追踪 cyan
const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    aliases: [],
    active: "text-rose-300 bg-rose-400/[0.08]",
    mobileActive: "text-rose-300",
  },
  {
    href: "/",
    label: "国库",
    icon: Landmark,
    aliases: [],
    active: "text-emerald-300 bg-emerald-400/[0.08]",
    mobileActive: "text-emerald-300",
  },
  {
    href: "/explore",
    label: "提案广场",
    icon: LayoutGrid,
    aliases: ["/proposal"],
    active: "text-indigo-300 bg-indigo-400/[0.08]",
    mobileActive: "text-indigo-300",
  },
  {
    href: "/certificates",
    label: "花信",
    icon: Sparkles,
    aliases: [],
    active: "text-amber-300 bg-amber-400/[0.08]",
    mobileActive: "text-amber-300",
  },
  {
    href: "/tracker",
    label: "资金追踪",
    icon: Route,
    aliases: [],
    active: "text-cyan-300 bg-cyan-400/[0.08]",
    mobileActive: "text-cyan-300",
  },
];

export function Header() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain, isPending } = useSwitchChain();
  const pathname = usePathname();
  const wrongNetwork = isConnected && chainId !== MONAD_CHAIN_ID;

  return (
    <>
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#050607]/70 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="relative block w-8 h-8 rounded-xl shadow-[0_0_20px_-4px_rgba(52,211,153,0.5)] transition-shadow group-hover:shadow-[0_0_28px_-2px_rgba(52,211,153,0.7)]">
              <img src="/logo/bloom-logo.svg" alt="Bloom Protocol" width={32} height={32} className="w-8 h-8 select-none" />
              <span className="absolute -right-0.5 -top-0.5 w-2.5 h-2.5 rounded-full bg-white/90 border-2 border-[#050607]" />
            </span>
            <span className="text-lg font-semibold tracking-tight">
              Bloom
              <span className="text-zinc-500 font-normal text-sm ml-1.5 hidden sm:inline">
                Protocol
              </span>
            </span>
          </Link>

          {/* Nav */}
          <nav className="hidden sm:flex items-center gap-1 text-sm">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href) ||
                    item.aliases.some((a) => pathname.startsWith(a));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-lg transition-all duration-200 flex items-center gap-1.5 ${
                    active
                      ? `${item.active} font-medium`
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.4 : 2} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Wallet */}
        {isConnected ? (
          <div className="flex items-center gap-2">
            {wrongNetwork && (
              <button
                onClick={() => switchChain({ chainId: MONAD_CHAIN_ID })}
                disabled={isPending}
                className="text-xs bg-amber-500/[0.08] border border-amber-500/30 text-amber-300 rounded-lg px-3 py-2 hover:bg-amber-500/[0.14] transition-colors"
              >
                {isPending ? "切换中…" : "切换到 Monad"}
              </button>
            )}
            <button
              onClick={() => disconnect()}
              className="flex items-center gap-2 text-sm bg-white/[0.04] border border-white/[0.09] rounded-xl px-4 py-2 hover:bg-white/[0.08] hover:border-white/[0.16] transition-all"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="num text-xs">{address?.slice(0, 6)}…{address?.slice(-4)}</span>
            </button>
          </div>
        ) : (
          <button
            onClick={() => connect({ connector: connectors[0] })}
            className="btn-primary !px-5 !py-2.5 !text-sm"
          >
            连接钱包
          </button>
        )}
      </div>
    </header>

    {/* 移动端底部导航 */}
    <nav className="sm:hidden fixed bottom-0 inset-x-0 z-50 border-t border-white/[0.06] bg-[#050607]/85 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href) ||
                item.aliases.some((a) => pathname.startsWith(a));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] transition-colors ${
                active ? item.mobileActive : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
    </>
  );
}
