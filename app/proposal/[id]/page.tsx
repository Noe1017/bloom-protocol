"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAccount } from "wagmi";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ThumbsUp, ThumbsDown } from "lucide-react";
import AIAuditCard from "@/components/ai-audit-card";
import { getDemoProposal } from "@/lib/demo-data";

export default function ProposalDetailPage() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id } = useParams();
  const { isConnected } = useAccount();
  const [vote, setVote] = useState<boolean | null>(null);

  const p = getDemoProposal(typeof id === "string" ? id : id?.[0] ?? "1") ?? null;

  if (!p) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-8 text-center">
        <p className="text-zinc-500 mb-4">未找到该提案</p>
        <Link
          href="/explore"
          className="text-emerald-400 hover:text-emerald-300 text-sm inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          返回提案广场
        </Link>
      </div>
    );
  }

  const forPercent =
    p.votesFor + p.votesAgainst > 0
      ? (p.votesFor / (p.votesFor + p.votesAgainst)) * 100
      : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 pt-14 pb-8">
      <Link
        href="/explore"
        className="text-sm text-zinc-500 hover:text-zinc-200 transition-colors mb-8 inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        返回提案广场
      </Link>

      {/* Header */}
      <div className="mb-10 animate-fade-up">
        <div className="flex items-center gap-3 mb-4">
          <span className="num text-xs text-zinc-600">提案 #{String(p.id).padStart(2, "0")}</span>
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border bg-blue-400/[0.08] text-blue-300 border-blue-400/[0.25]">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            {p.status}
          </span>
          <span className="num text-xs text-zinc-500">剩余 {p.timeLeft}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-4">{p.title}</h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-500">
          <span className="num">发起人 {p.proposer}</span>
          <span className="text-zinc-700">|</span>
          <span>受益方 {p.beneficiary}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="glass p-6 animate-fade-up animate-delay-1">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-zinc-500 mb-4">
              项目详情
            </h2>
            <p className="text-zinc-300 whitespace-pre-line leading-relaxed text-[15px]">
              {p.description}
            </p>
          </div>

          {/* AI 审计官 */}
          <div className="animate-fade-up animate-delay-2">
            <AIAuditCard
              title={p.title}
              description={p.description}
              amount={p.amount}
              milestones={p.milestones.map((m) => ({
                name: m.name,
                amount: m.amount,
              }))}
            />
          </div>

          {/* Milestones */}
          <div className="glass p-6 animate-fade-up animate-delay-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-zinc-500 mb-5">
              里程碑 · 分阶段拨付
            </h2>
            <div className="space-y-3">
              {p.milestones.map((m, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] hover:border-white/[0.1] transition-colors"
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      m.completed
                        ? "bg-emerald-400/15 text-emerald-300"
                        : "bg-white/[0.05] text-zinc-500"
                    }`}
                  >
                    {m.completed ? (
                      <Check className="w-4 h-4" strokeWidth={2.5} />
                    ) : (
                      <span className="num text-sm">{i + 1}</span>
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{m.name}</div>
                    <div className="num text-xs text-zinc-500 mt-0.5">{m.amount} MON</div>
                  </div>
                  <span
                    className={`text-xs shrink-0 ${
                      m.completed ? "text-emerald-400" : "text-zinc-600"
                    }`}
                  >
                    {m.completed ? "已拨付" : "待拨付"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Transaction History */}
          {p.txHistory && p.txHistory.length > 0 && (
            <div className="glass p-6">
              <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-zinc-500 mb-5">
                资金流向
              </h2>
              <div className="space-y-2.5">
                {p.txHistory.map((tx, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 text-sm p-3 rounded-lg bg-white/[0.02]"
                  >
                    <span className="num text-xs text-emerald-300/80">{tx.from}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-700" strokeWidth={2.2} />
                    <span className="num text-xs text-emerald-300/80">{tx.to}</span>
                    <span className="num text-zinc-300 ml-auto">{tx.amount}</span>
                    <span className="text-[10px] text-zinc-400 bg-white/[0.05] border border-white/[0.07] px-2 py-0.5 rounded-full">
                      {tx.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Amount */}
          <div className="glass gradient-border p-6 text-center animate-fade-up animate-delay-1">
            <div className="num text-4xl font-semibold text-gradient-brand">
              {p.amount}
            </div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mt-1.5">
              申请金额 · MON
            </div>
          </div>

          {/* Voting */}
          <div className="glass p-6 animate-fade-up animate-delay-2">
            <h3 className="text-sm font-semibold text-zinc-400 mb-5">社区投票</h3>
            <div className="flex gap-4 mb-4">
              <div className="flex-1 text-center p-3 rounded-xl bg-emerald-400/[0.05] border border-emerald-400/[0.12]">
                <div className="num text-2xl font-semibold text-emerald-400 inline-flex items-center gap-1.5">
                  <ThumbsUp className="w-4 h-4" strokeWidth={2.2} />
                  {p.votesFor}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">支持</div>
              </div>
              <div className="flex-1 text-center p-3 rounded-xl bg-red-400/[0.05] border border-red-400/[0.12]">
                <div className="num text-2xl font-semibold text-red-400 inline-flex items-center gap-1.5">
                  <ThumbsDown className="w-4 h-4" strokeWidth={2.2} />
                  {p.votesAgainst}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">反对</div>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden mb-5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700"
                style={{ width: `${forPercent}%` }}
              />
            </div>

            {isConnected && p.status === "投票中" ? (
              <div className="space-y-2.5">
                <button
                  onClick={() => setVote(true)}
                  className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    vote === true
                      ? "bg-emerald-500/90 text-emerald-950 shadow-[0_0_20px_-4px_rgba(52,211,153,0.5)]"
                      : "bg-white/[0.04] border border-white/[0.09] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  投支持票
                </button>
                <button
                  onClick={() => setVote(false)}
                  className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    vote === false
                      ? "bg-red-500/90 text-red-950 shadow-[0_0_20px_-4px_rgba(239,68,68,0.5)]"
                      : "bg-white/[0.04] border border-white/[0.09] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  投反对票
                </button>
              </div>
            ) : (
              <p className="text-xs text-zinc-600 text-center">
                {!isConnected ? "连接钱包后参与投票" : "投票已结束"}
              </p>
            )}
          </div>

          {/* Link to tracker */}
          <Link
            href="/tracker"
            className="glass glass-hover flex items-center justify-center gap-2 text-center text-sm text-emerald-400 hover:text-emerald-300 p-4"
          >
            查看完整资金追踪
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </div>
  );
}
