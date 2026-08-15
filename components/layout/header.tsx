"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";

const MONAD_CHAIN_ID = 10143;

const NAV_ITEMS = [
  { href: "/", label: "国库" },
  { href: "/explore", label: "提案广场" },
  { href: "/tracker", label: "资金追踪" },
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
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#050607]/70 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-base font-bold text-emerald-950 shadow-[0_0_20px_-4px_rgba(52,211,153,0.5)] transition-shadow group-hover:shadow-[0_0_28px_-2px_rgba(52,211,153,0.7)]">
              B
              <span className="absolute -right-0.5 -top-0.5 w-2.5 h-2.5 rounded-full bg-emerald-300 border-2 border-[#050607]" />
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
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-lg transition-all duration-200 ${
                    active
                      ? "text-emerald-300 bg-emerald-400/[0.08] font-medium"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                  }`}
                >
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
  );
}
