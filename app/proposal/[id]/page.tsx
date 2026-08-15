"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAccount, useConfig, useReadContract, useWriteContract } from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import AIAuditCard from "@/components/ai-audit-card";
import AnimatedNumber from "@/components/animated-number";
import { CONTRACTS } from "@/lib/contracts";
import { getDemoExtra } from "@/lib/demo-data";
import {
  useProposal,
  mapProposal,
  type RawProposal,
  STATUS_META,
  ZERO_HASH,
  MONAD_CHAIN_ID,
  formatMon,
  formatTimeLeft,
  truncateAddr,
} from "@/lib/use-proposals";

export default function ProposalDetailPage() {
  const { id } = useParams();
  const numId =
    typeof id === "string" ? parseInt(id, 10) : id?.[0] ? parseInt(id[0], 10) : 1;
  const { address, chainId, isConnected } = useAccount();
  const config = useConfig();
  const [pendingVote, setPendingVote] = useState<boolean | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [voteSuccess, setVoteSuccess] = useState<boolean | null>(null);
  const { writeContractAsync } = useWriteContract();

  const query = useProposal(numId);
  const p = query.data ? mapProposal(query.data as unknown as RawProposal) : null;
  const extra = p ? getDemoExtra(p.id) : undefined;

  // ---- 投票相关链上状态（hooks 必须早于条件返回） ----
  const hasVotedQuery = useReadContract({
    address: CONTRACTS.proposalManager.address,
    abi: CONTRACTS.proposalManager.abi,
    functionName: "hasVoted",
    args: address ? [BigInt(numId), address] : undefined,
    chainId: MONAD_CHAIN_ID,
    query: { enabled: isConnected && !!address },
  });
  const votedForQuery = useReadContract({
    address: CONTRACTS.proposalManager.address,
    abi: CONTRACTS.proposalManager.abi,
    functionName: "votedFor",
    args: address ? [BigInt(numId), address] : undefined,
    chainId: MONAD_CHAIN_ID,
    query: { enabled: isConnected && !!address },
  });
  const blmBalanceQuery = useReadContract({
    address: CONTRACTS.bloomToken.address,
    abi: CONTRACTS.bloomToken.abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: MONAD_CHAIN_ID,
    query: { enabled: isConnected && !!address },
  });

  // 发起真实投票交易 → 等回执 → 刷新链上数据
  const castVote = async (support: boolean) => {
    if (!address) return;
    setPendingVote(support);
    setVoteError(null);
    setVoteSuccess(null);
    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.proposalManager.address,
        abi: CONTRACTS.proposalManager.abi,
        functionName: "vote",
        args: [BigInt(numId), support],
        chainId: MONAD_CHAIN_ID,
        // vote() 含 bloomCertificate.votingPowerOf() 外部调用，Monad 上实测 200k gas 会回滚；
        // 显式给足 gas，避免钱包估算偏低导致现场投票失败
        gas: 500_000n,
      });
      await waitForTransactionReceipt(config, { hash });
      query.refetch();
      hasVotedQuery.refetch();
      votedForQuery.refetch();
      // 成功提示：票数会随 refetch 滚动更新，绿闪提示 3 秒
      setVoteSuccess(support);
      setTimeout(() => setVoteSuccess(null), 3000);
    } catch (e) {
      const msg = (e as { shortMessage?: string }).shortMessage ?? "交易失败";
      setVoteError(
        msg.toLowerCase().includes("rejected")
          ? "已在钱包中取消"
          : `交易失败：${msg}`
      );
    } finally {
      setPendingVote(null);
    }
  };

  // 将 AI 审计报告哈希锚定上链（setAIReportHash，只可锚定一次）
  const anchorReport = async (reportHash: string) => {
    if (!address) throw new Error("请先连接钱包以锚定审计报告");
    const hash = await writeContractAsync({
      address: CONTRACTS.proposalManager.address,
      abi: CONTRACTS.proposalManager.abi,
      functionName: "setAIReportHash",
      args: [BigInt(numId), reportHash as `0x${string}`],
      chainId: MONAD_CHAIN_ID,
    });
    await waitForTransactionReceipt(config, { hash });
    query.refetch();
  };

  // ---- 加载中 ----
  if (query.isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-14 pb-8">
        <div className="glass p-6 animate-pulse mb-8">
          <div className="h-8 w-2/3 bg-white/[0.06] rounded mb-4" />
          <div className="h-4 w-full bg-white/[0.04] rounded mb-2" />
          <div className="h-4 w-3/4 bg-white/[0.04] rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass h-64 animate-pulse" />
          <div className="glass h-64 animate-pulse" />
        </div>
      </div>
    );
  }

  // ---- 读取失败 ----
  if (query.isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-8 text-center">
        <p className="text-zinc-400 mb-1">链上数据读取失败</p>
        <p className="text-xs text-zinc-600 mb-5">Monad 公共 RPC 暂时不可用，请重试</p>
        <button onClick={() => query.refetch()} className="btn-ghost inline-flex">
          <RefreshCw className="w-4 h-4" strokeWidth={2.2} />
          重新加载
        </button>
      </div>
    );
  }

  // ---- 未找到 ----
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

  const meta = STATUS_META[p.status] ?? STATUS_META[0];
  // 票数为 BLM 加权（wei 单位），格式化后转 number 用于百分比计算
  const votesFor = Number(formatMon(p.votesFor));
  const votesAgainst = Number(formatMon(p.votesAgainst));
  const forPercent =
    votesFor + votesAgainst > 0 ? (votesFor / (votesFor + votesAgainst)) * 100 : 0;
  const amountNum = Number(formatMon(p.amount));
  const votingOpen = p.status === 0 && Date.now() / 1000 <= p.votingEnds;
  const wrongChain = isConnected && chainId !== MONAD_CHAIN_ID;
  // wagmi 对 JSON ABI 的重载推断会回退为 {}，运行时值实为 bigint，此处显式断言
  const blmWeight = blmBalanceQuery.data
    ? formatMon(blmBalanceQuery.data as bigint)
    : "0";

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
          <span className="num text-xs text-zinc-600">
            提案 #{String(p.id).padStart(2, "0")}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${meta.badge}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
            {meta.label}
          </span>
          <span className="num text-xs text-zinc-500">
            剩余 {formatTimeLeft(p.votingEnds)}
          </span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-4">
          {p.title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-500">
          <span className="num">发起人 {truncateAddr(p.proposer)}</span>
          <span className="text-zinc-700">|</span>
          <span>
            受益方 {extra?.beneficiaryName ?? "未知"}{" "}
            <span className="num text-zinc-600">· {truncateAddr(p.beneficiary)}</span>
          </span>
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
              amount={amountNum}
              milestones={p.milestoneNames.map((name, i) => ({
                name,
                amount: Number(formatMon(p.milestoneAmounts[i] ?? 0n)),
              }))}
              reportHash={p.aiReportHash !== ZERO_HASH ? p.aiReportHash : undefined}
              onAnchored={isConnected && !wrongChain ? anchorReport : undefined}
            />
          </div>

          {/* Milestones */}
          <div className="glass p-6 animate-fade-up animate-delay-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-zinc-500 mb-5">
              里程碑 · 分阶段拨付
            </h2>
            <div className="space-y-3">
              {p.milestoneNames.map((name, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] hover:border-white/[0.1] transition-colors"
                >
                  <span className="w-8 h-8 rounded-full bg-white/[0.05] text-zinc-500 flex items-center justify-center shrink-0">
                    <span className="num text-sm">{i + 1}</span>
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{name}</div>
                    <div className="num text-xs text-zinc-500 mt-0.5">
                      {formatMon(p.milestoneAmounts[i] ?? 0n)} MON
                    </div>
                  </div>
                  <span className="text-xs shrink-0 text-zinc-600">待拨付</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Amount */}
          <div className="glass gradient-border p-6 text-center animate-fade-up animate-delay-1">
            <div className="num text-4xl font-semibold text-gradient-brand">
              {formatMon(p.amount)}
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
                  <AnimatedNumber value={votesFor} decimals={0} duration={1000} />
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">支持</div>
              </div>
              <div className="flex-1 text-center p-3 rounded-xl bg-red-400/[0.05] border border-red-400/[0.12]">
                <div className="num text-2xl font-semibold text-red-400 inline-flex items-center gap-1.5">
                  <ThumbsDown className="w-4 h-4" strokeWidth={2.2} />
                  <AnimatedNumber value={votesAgainst} decimals={0} duration={1000} />
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">反对</div>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700"
                style={{ width: `${forPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-zinc-600 mb-5">票数按 BLM 持仓加权（链上实时）</p>

            {votingOpen ? (
              !isConnected ? (
                <p className="text-xs text-zinc-600 text-center">连接钱包后参与投票</p>
              ) : wrongChain ? (
                <p className="text-xs text-amber-300/80 text-center">
                  请先将钱包切换到 Monad 测试网（页头「切换到 Monad」按钮）
                </p>
              ) : hasVotedQuery.data ? (
                <div className="text-center py-2">
                  <p className="text-sm text-emerald-300 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} />
                    你已投{votedForQuery.data ? "支持" : "反对"}票
                  </p>
                  <p className="text-[11px] text-zinc-600 mt-1.5">
                    票数已按你的 BLM 持仓加权计入
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-zinc-500 text-center">
                    你的投票权重：
                    <span className="num text-emerald-300">{blmWeight}</span> BLM
                  </p>
                  <button
                    onClick={() => castVote(true)}
                    disabled={pendingVote !== null}
                    className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 ${
                      pendingVote === true
                        ? "bg-emerald-500/90 text-emerald-950 shadow-[0_0_20px_-4px_rgba(52,211,153,0.5)]"
                        : "bg-white/[0.04] border border-white/[0.09] text-zinc-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    {pendingVote === true ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
                    ) : (
                      <ThumbsUp className="w-4 h-4" strokeWidth={2.2} />
                    )}
                    {pendingVote === true ? "交易确认中…" : "投支持票"}
                  </button>
                  <button
                    onClick={() => castVote(false)}
                    disabled={pendingVote !== null}
                    className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 ${
                      pendingVote === false
                        ? "bg-red-500/90 text-red-950 shadow-[0_0_20px_-4px_rgba(239,68,68,0.5)]"
                        : "bg-white/[0.04] border border-white/[0.09] text-zinc-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    {pendingVote === false ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
                    ) : (
                      <ThumbsDown className="w-4 h-4" strokeWidth={2.2} />
                    )}
                    {pendingVote === false ? "交易确认中…" : "投反对票"}
                  </button>
                  {voteSuccess !== null && (
                    <div
                      className={`flex items-center justify-center gap-1.5 text-xs animate-fade-up ${
                        voteSuccess ? "text-emerald-300" : "text-red-400"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                      {voteSuccess ? "已投支持票 · 链上已确认" : "已投反对票 · 链上已确认"}
                    </div>
                  )}
                  {voteError && (
                    <p className="text-[11px] text-red-400 text-center">{voteError}</p>
                  )}
                </div>
              )
            ) : (
              <p className="text-xs text-zinc-600 text-center">投票已结束</p>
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
