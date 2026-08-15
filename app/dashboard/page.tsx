"use client";

// Dashboard —— 中枢总览页：协议统计 / 我的治理权益 / 待投提案 / 功能入口
// 全部数据直接来自 Monad 链上（与各功能页同源，此处做聚合展示）

import Link from "next/link";
import { useAccount, useConnect, useReadContract, useReadContracts } from "wagmi";
import { formatEther } from "viem";
import {
  Activity,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Flower2,
  Gavel,
  HeartHandshake,
  Landmark,
  LayoutGrid,
  ListChecks,
  Route,
  Sparkles,
  Vote,
  Wallet,
} from "lucide-react";
import { CONTRACTS } from "@/lib/contracts";
import { useAllProposals, formatTimeLeft } from "@/lib/use-proposals";
import AnimatedNumber from "@/components/animated-number";

const ZERO = "0x0000000000000000000000000000000000000000" as const;

// 四大功能入口（图标与身份色同各功能页 favicon 瓦片色）
const QUICK_LINKS = [
  {
    href: "/",
    icon: Landmark,
    title: "国库",
    desc: "捐赠 MON · 铸 BLM",
    accent: "text-emerald-300",
    chip: "bg-emerald-400/[0.08] border-emerald-400/[0.18]",
    hover: "hover:border-emerald-400/[0.35]",
  },
  {
    href: "/explore",
    icon: LayoutGrid,
    title: "提案广场",
    desc: "一币一票 · 决定资金去向",
    accent: "text-indigo-300",
    chip: "bg-indigo-400/[0.08] border-indigo-400/[0.18]",
    hover: "hover:border-indigo-400/[0.35]",
  },
  {
    href: "/certificates",
    icon: Sparkles,
    title: "花信",
    desc: "限量 NFT · 持有治理权重",
    accent: "text-amber-300",
    chip: "bg-amber-400/[0.08] border-amber-400/[0.18]",
    hover: "hover:border-amber-400/[0.35]",
  },
  {
    href: "/tracker",
    icon: Route,
    title: "资金追踪",
    desc: "每一笔 MON · 全程链上可见",
    accent: "text-cyan-300",
    chip: "bg-cyan-400/[0.08] border-cyan-400/[0.18]",
    hover: "hover:border-cyan-400/[0.35]",
  },
];

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();

  // —— 我的治理权益 ——
  const { data: blmBalance } = useReadContract({
    address: CONTRACTS.bloomToken.address,
    abi: CONTRACTS.bloomToken.abi,
    functionName: "balanceOf",
    args: [address ?? ZERO],
  });
  const { data: votingPower } = useReadContract({
    address: CONTRACTS.bloomCertificate.address,
    abi: CONTRACTS.bloomCertificate.abi,
    functionName: "votingPowerOf",
    args: [address ?? ZERO],
  });
  const { data: certCount } = useReadContract({
    address: CONTRACTS.bloomCertificate.address,
    abi: CONTRACTS.bloomCertificate.abi,
    functionName: "balanceOf",
    args: [address ?? ZERO],
  });
  const { data: goldCount } = useReadContract({
    address: CONTRACTS.bloomAward.address,
    abi: CONTRACTS.bloomAward.abi,
    functionName: "balanceOf",
    args: [address ?? ZERO, 1n],
  });

  // —— 协议统计 ——
  const { data: balance } = useReadContract({
    address: CONTRACTS.treasury.address,
    abi: CONTRACTS.treasury.abi,
    functionName: "getBalance",
  });
  const { data: totalDonated } = useReadContract({
    address: CONTRACTS.treasury.address,
    abi: CONTRACTS.treasury.abi,
    functionName: "totalDonated",
  });
  const { data: tiersData } = useReadContracts({
    contracts: [1n, 2n, 3n].map((tierId) => ({
      address: CONTRACTS.bloomCertificate.address,
      abi: CONTRACTS.bloomCertificate.abi,
      functionName: "tiers",
      args: [tierId],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any,
  });
  // 已铸花信 = 三档 minted 之和（tiers struct：price/maxSupply/minted/voteWeight）
  const totalMinted = tiersData?.reduce((sum, t) => {
    const minted = (t as { result?: { minted?: bigint } }).result?.minted;
    return typeof minted === "bigint" ? sum + minted : sum;
  }, 0n);
  const { data: goldAwarded } = useReadContract({
    address: CONTRACTS.bloomAward.address,
    abi: CONTRACTS.bloomAward.abi,
    functionName: "totalAwarded",
  });

  const { proposals } = useAllProposals();
  const active = proposals.filter((p) => p.status === 0);
  const executed = proposals.filter((p) => p.status === 3);
  // 即将结束的投票排前面，最多展示 3 条
  const votingSoon = [...active]
    .sort((a, b) => a.votingEnds - b.votingEnds)
    .slice(0, 3);

  const personalCards = [
    {
      label: "我的 BLM",
      icon: Coins,
      chip: "bg-emerald-400/[0.08] border-emerald-400/[0.18]",
      accent: "text-emerald-300",
      value:
        typeof blmBalance === "bigint" ? formatEther(blmBalance) : "—",
      sub: "治理代币",
    },
    {
      label: "投票权重",
      icon: Gavel,
      chip: "bg-indigo-400/[0.08] border-indigo-400/[0.18]",
      accent: "text-indigo-300",
      value:
        typeof votingPower === "bigint" ? formatEther(votingPower) : "—",
      sub: "BLM 加权",
    },
    {
      label: "我的花信",
      icon: Flower2,
      chip: "bg-amber-400/[0.08] border-amber-400/[0.18]",
      accent: "text-amber-300",
      value:
        typeof certCount === "bigint" ? certCount.toString() : "—",
      sub: "枚 NFT",
    },
    {
      label: "金葵",
      icon: Award,
      chip: "bg-amber-400/[0.08] border-amber-400/[0.18]",
      accent: "text-amber-300",
      value:
        typeof goldCount === "bigint"
          ? goldCount > 0n
            ? "已获授"
            : "—"
          : "—",
      sub: "终极荣誉",
      highlight: true,
    },
  ];

  // 协议统计卡片（图标与身份色同各功能页 favicon 瓦片色）
  const statCards = [
    {
      label: "国库余额",
      icon: Landmark,
      chip: "bg-emerald-400/[0.08] border-emerald-400/[0.18]",
      accent: "text-emerald-300",
      valueClass: "text-gradient-brand",
      value:
        typeof balance === "bigint" ? (
          <AnimatedNumber value={Number(formatEther(balance))} />
        ) : (
          "—"
        ),
      sub: "MON · 实时链上",
    },
    {
      label: "累计捐赠",
      icon: HeartHandshake,
      chip: "bg-emerald-400/[0.08] border-emerald-400/[0.18]",
      accent: "text-emerald-300",
      valueClass: "text-gradient-brand",
      value:
        typeof totalDonated === "bigint" ? (
          <AnimatedNumber value={Number(formatEther(totalDonated))} />
        ) : (
          "—"
        ),
      sub: "MON · 自协议上线",
    },
    {
      label: "投票中提案",
      icon: Vote,
      chip: "bg-indigo-400/[0.08] border-indigo-400/[0.18]",
      accent: "text-indigo-300",
      valueClass: "text-indigo-300",
      value: active.length,
      sub: `提案共 ${proposals.length} 个`,
    },
    {
      label: "已执行提案",
      icon: CheckCircle2,
      chip: "bg-violet-400/[0.08] border-violet-400/[0.18]",
      accent: "text-violet-300",
      valueClass: "text-violet-300",
      value: executed.length,
      sub: "里程碑释放中",
    },
    {
      label: "已铸花信",
      icon: Sparkles,
      chip: "bg-amber-400/[0.08] border-amber-400/[0.18]",
      accent: "text-amber-300",
      valueClass: "text-amber-300",
      value: typeof totalMinted === "bigint" ? totalMinted.toString() : "—",
      sub: "枚 NFT · 链上铸造",
    },
    {
      label: "金葵已授予",
      icon: Crown,
      chip: "bg-amber-400/[0.08] border-amber-400/[0.18]",
      accent: "text-amber-300",
      valueClass: "text-amber-300",
      value:
        typeof goldAwarded === "bigint"
          ? `${goldAwarded.toString()} / 24`
          : "— / 24",
      sub: "终极荣誉 · 仅协议方授予",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
      {/* ===== 页头 ===== */}
      <div className="text-center mb-14 animate-fade-up">
        <div className="mb-5">
          <span className="section-label">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
            Dashboard · 实时链上数据
          </span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.2] mb-5">
          因为看见，
          <span className="block text-gradient-brand">所以发生</span>
        </h1>
        <p className="text-zinc-500 max-w-xl mx-auto leading-relaxed">
          协议全局与你的治理权益，一处尽览。
          <br className="sm:hidden" />
          每一项数据都直接来自 Monad 链上。
        </p>
      </div>

      {/* ===== 我的治理权益 ===== */}
      <section className="mb-12">
        <h2 className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-zinc-500 mb-4">
          <span className="w-7 h-7 rounded-lg bg-rose-400/[0.08] border border-rose-400/[0.18] flex items-center justify-center">
            <Wallet className="w-4 h-4 text-rose-300" strokeWidth={2.2} />
          </span>
          我的治理权益
        </h2>
        {isConnected ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-fade-up">
            {personalCards.map((c) => (
              <div
                key={c.label}
                className={`glass glass-hover p-5 text-center ${
                  c.highlight ? "gradient-border" : ""
                }`}
              >
                <div
                  className={`w-7 h-7 mx-auto rounded-lg border flex items-center justify-center mb-2 ${c.chip}`}
                >
                  <c.icon className={`w-4 h-4 ${c.accent}`} strokeWidth={2.2} />
                </div>
                <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-2">
                  {c.label}
                </div>
                <div
                  className={`num text-2xl sm:text-3xl font-semibold mb-1 ${
                    c.highlight ? "text-amber-300" : "text-zinc-100"
                  }`}
                >
                  {c.value}
                </div>
                <div className="text-xs text-zinc-500">{c.sub}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass p-8 text-center animate-fade-up">
            <div className="w-10 h-10 mx-auto rounded-xl bg-rose-400/[0.08] border border-rose-400/[0.18] flex items-center justify-center mb-4">
              <Wallet className="w-5 h-5 text-rose-300" strokeWidth={2} />
            </div>
            <p className="text-sm text-zinc-400 mb-5">
              连接钱包后，这里会显示你的 BLM 余额、投票权重、花信与金葵。
            </p>
            <button
              onClick={() => connect({ connector: connectors[0] })}
              className="btn-primary !px-5 !py-2.5 !text-sm"
            >
              连接钱包
            </button>
          </div>
        )}
      </section>

      {/* ===== 协议统计 ===== */}
      <section className="mb-12">
        <h2 className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-zinc-500 mb-4">
          <span className="w-7 h-7 rounded-lg bg-emerald-400/[0.08] border border-emerald-400/[0.18] flex items-center justify-center">
            <Activity className="w-4 h-4 text-emerald-300" strokeWidth={2.2} />
          </span>
          协议统计
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-fade-up">
          {statCards.map((c) => (
            <div key={c.label} className="glass glass-hover p-5">
              <div className="flex items-center gap-2 mb-2.5">
                <div
                  className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${c.chip}`}
                >
                  <c.icon className={`w-3.5 h-3.5 ${c.accent}`} strokeWidth={2.2} />
                </div>
                <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  {c.label}
                </span>
              </div>
              <div
                className={`num text-2xl sm:text-3xl font-semibold mb-1 ${c.valueClass}`}
              >
                {c.value}
              </div>
              <div className="text-xs text-zinc-500">{c.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== 投票中的提案 ===== */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-zinc-500">
            <span className="w-7 h-7 rounded-lg bg-indigo-400/[0.08] border border-indigo-400/[0.18] flex items-center justify-center">
              <ListChecks className="w-4 h-4 text-indigo-300" strokeWidth={2.2} />
            </span>
            投票中的提案
          </h2>
          <Link
            href="/explore"
            className="text-xs text-zinc-500 hover:text-indigo-300 transition-colors inline-flex items-center gap-1"
          >
            查看全部
            <ArrowRight className="w-3 h-3" strokeWidth={2.2} />
          </Link>
        </div>
        {votingSoon.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-up">
            {votingSoon.map((p) => (
              <Link
                key={p.id}
                href={`/proposal/${p.id}`}
                className="glass glass-hover p-5 group"
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="w-6 h-6 rounded-lg bg-indigo-400/[0.08] border border-indigo-400/[0.18] flex items-center justify-center shrink-0">
                    <Vote className="w-3.5 h-3.5 text-indigo-300" strokeWidth={2.2} />
                  </span>
                  <span className="text-xs text-blue-300">
                    投票中 · 剩 {formatTimeLeft(p.votingEnds)}
                  </span>
                </div>
                <div className="font-medium text-sm leading-snug mb-3 group-hover:text-indigo-300 transition-colors">
                  {p.title}
                </div>
                <div className="text-xs text-zinc-500">
                  赞成 {formatEther(p.votesFor)} / 反对 {formatEther(p.votesAgainst)}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="glass p-6 text-center text-sm text-zinc-500 animate-fade-up">
            <div className="w-8 h-8 mx-auto rounded-lg bg-indigo-400/[0.08] border border-indigo-400/[0.18] flex items-center justify-center mb-3">
              <ListChecks className="w-4 h-4 text-indigo-300" strokeWidth={2.2} />
            </div>
            当前没有投票中的提案
          </div>
        )}
      </section>

      {/* ===== 功能入口 ===== */}
      <section>
        <h2 className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-zinc-500 mb-4">
          <span className="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center">
            <Compass className="w-4 h-4 text-zinc-300" strokeWidth={2.2} />
          </span>
          功能入口
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
          {QUICK_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`glass glass-hover p-5 group transition-colors ${l.hover}`}
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${l.chip}`}
              >
                <l.icon className={`w-5 h-5 ${l.accent}`} strokeWidth={2} />
              </div>
              <div className="font-semibold mb-1">{l.title}</div>
              <div className="text-xs text-zinc-500 leading-relaxed">{l.desc}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
