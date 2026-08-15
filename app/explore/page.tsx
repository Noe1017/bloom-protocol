"use client";

import Link from "next/link";
import { useAccount } from "wagmi";
import { Plus, ThumbsUp, ThumbsDown, RefreshCw, ShieldCheck } from "lucide-react";
import {
  useAllProposals,
  STATUS_META,
  ZERO_HASH,
  formatMon,
  formatTimeLeft,
  truncateAddr,
} from "@/lib/use-proposals";

export default function ExplorePage() {
  const { isConnected } = useAccount();
  const { proposals, isLoading, isError, refetch } = useAllProposals();

  return (
    <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
      <div className="flex items-end justify-between mb-10 animate-fade-up">
        <div>
          <div className="mb-4">
            <span className="section-label">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              On-chain · Monad Testnet
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-3">
            提案<span className="text-gradient-brand">广场</span>
          </h1>
          <p className="text-zinc-500">
            提案数据实时读取自链上合约，每一票都由你持有的 BLM 加权。
          </p>
        </div>
        {isConnected && (
          <Link href="/proposal/new" className="btn-primary shrink-0 hidden sm:inline-flex">
            <Plus className="w-4 h-4" strokeWidth={2.4} />
            发起提案
          </Link>
        )}
      </div>

      {/* 加载骨架 */}
      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass p-6 animate-pulse">
              <div className="flex items-start justify-between gap-6">
                <div className="flex-1">
                  <div className="h-5 w-2/3 bg-white/[0.06] rounded mb-3" />
                  <div className="h-4 w-full bg-white/[0.04] rounded mb-2" />
                  <div className="h-4 w-1/2 bg-white/[0.04] rounded" />
                </div>
                <div className="w-20 h-8 bg-white/[0.06] rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 读取失败 */}
      {!isLoading && isError && (
        <div className="glass p-10 text-center">
          <p className="text-zinc-400 mb-1">链上数据读取失败</p>
          <p className="text-xs text-zinc-600 mb-5">Monad 公共 RPC 暂时不可用，请重试</p>
          <button onClick={refetch} className="btn-ghost inline-flex">
            <RefreshCw className="w-4 h-4" strokeWidth={2.2} />
            重新加载
          </button>
        </div>
      )}

      {/* 提案列表 */}
      {!isLoading && !isError && (
        <div className="space-y-4">
          {proposals.map((p, idx) => {
            const meta = STATUS_META[p.status] ?? STATUS_META[0];
            return (
              <Link
                key={p.id}
                href={`/proposal/${p.id}`}
                className="block glass glass-hover p-6 animate-fade-up"
                style={{ animationDelay: `${0.06 * idx}s` }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2.5">
                      <span className="num text-xs text-zinc-600">
                        #{String(p.id).padStart(2, "0")}
                      </span>
                      <h3 className="text-lg font-semibold truncate">{p.title}</h3>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${meta.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                      {p.aiReportHash !== ZERO_HASH ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-400/[0.08] border border-violet-400/[0.25] text-violet-300 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" strokeWidth={2.2} />
                          AI 已锚定
                        </span>
                      ) : (
                        p.id === 5 && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-400/[0.08] border border-violet-400/[0.25] text-violet-300 inline-flex items-center gap-1 animate-pulse-soft">
                            AI 审计案例
                          </span>
                        )
                      )}
                    </div>
                    <p className="text-sm text-zinc-500 line-clamp-2 mb-4 leading-relaxed">
                      {p.description}
                    </p>
                    <div className="flex items-center gap-6 text-xs text-zinc-600">
                      <span className="num">发起人 {truncateAddr(p.proposer)}</span>
                      <span className="num">剩余 {formatTimeLeft(p.votingEnds)}</span>
                    </div>
                  </div>
                  <div className="flex sm:flex-col sm:items-end items-center justify-between sm:justify-start gap-3 shrink-0">
                    <div className="num text-2xl font-semibold text-gradient-brand">
                      {formatMon(p.amount)}
                    </div>
                    <div className="text-[11px] text-zinc-600 mt-0.5 hidden sm:block">MON</div>
                    <div className="text-xs text-zinc-500 sm:mt-2 flex items-center gap-3">
                      <span className="num inline-flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3 text-emerald-400/70" strokeWidth={2.2} />
                        {formatMon(p.votesFor)}
                      </span>
                      <span className="num inline-flex items-center gap-1">
                        <ThumbsDown className="w-3 h-3 text-red-400/70" strokeWidth={2.2} />
                        {formatMon(p.votesAgainst)}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
