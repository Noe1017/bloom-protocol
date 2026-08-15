"use client";

import Link from "next/link";
import { useAccount } from "wagmi";
import { Plus, ThumbsUp, ThumbsDown } from "lucide-react";
import { DEMO_PROPOSALS } from "@/lib/demo-data";

const statusColors: Record<string, string> = {
  "投票中": "bg-blue-400/[0.08] text-blue-300 border-blue-400/[0.25]",
  "已通过": "bg-emerald-400/[0.08] text-emerald-300 border-emerald-400/[0.25]",
  "已驳回": "bg-red-400/[0.08] text-red-300 border-red-400/[0.25]",
  "已执行": "bg-violet-400/[0.08] text-violet-300 border-violet-400/[0.25]",
};

const statusDots: Record<string, string> = {
  "投票中": "bg-blue-400",
  "已通过": "bg-emerald-400",
  "已驳回": "bg-red-400",
  "已执行": "bg-violet-400",
};

export default function ExplorePage() {
  const { isConnected } = useAccount();

  return (
    <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
      <div className="flex items-end justify-between mb-10 animate-fade-up">
        <div>
          <div className="mb-4">
            <span className="section-label">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Community Proposals
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-3">
            提案<span className="text-gradient-brand">广场</span>
          </h1>
          <p className="text-zinc-500">
            浏览并投票支持社区资助提案。每一票都由你持有的 BLM 加权。
          </p>
        </div>
        {isConnected && (
          <Link href="/proposal/new" className="btn-primary shrink-0 hidden sm:inline-flex">
            <Plus className="w-4 h-4" strokeWidth={2.4} />
            发起提案
          </Link>
        )}
      </div>

      <div className="space-y-4">
        {DEMO_PROPOSALS.map((p, idx) => (
          <Link
            key={p.id}
            href={`/proposal/${p.id}`}
            className="block glass glass-hover p-6 animate-fade-up"
            style={{ animationDelay: `${0.06 * idx}s` }}
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2.5">
                  <span className="num text-xs text-zinc-600">#{String(p.id).padStart(2, "0")}</span>
                  <h3 className="text-lg font-semibold truncate">{p.title}</h3>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${statusColors[p.status]}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${statusDots[p.status] || "bg-zinc-500"}`} />
                    {p.status}
                  </span>
                  {p.id === 5 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-400/[0.08] border border-violet-400/[0.25] text-violet-300">
                      AI 审计案例
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-500 line-clamp-2 mb-4 leading-relaxed">
                  {p.description}
                </p>
                <div className="flex items-center gap-6 text-xs text-zinc-600">
                  <span className="num">发起人 {p.proposer}</span>
                  <span className="num">剩余 {p.timeLeft}</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="num text-2xl font-semibold text-gradient-brand">
                  {p.amount}
                </div>
                <div className="text-[11px] text-zinc-600 mt-0.5">MON</div>
                <div className="text-xs text-zinc-500 mt-2 flex items-center gap-3">
                  <span className="num inline-flex items-center gap-1">
                    <ThumbsUp className="w-3 h-3 text-emerald-400/70" strokeWidth={2.2} />
                    {p.votesFor}
                  </span>
                  <span className="num inline-flex items-center gap-1">
                    <ThumbsDown className="w-3 h-3 text-red-400/70" strokeWidth={2.2} />
                    {p.votesAgainst}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
