"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useConfig } from "wagmi";
import { formatEther, parseEther } from "viem";
import { Scale, Bot, ShieldCheck, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";
import { CONTRACTS } from "@/lib/contracts";
import { waitForTransactionReceipt } from "wagmi/actions";
import AnimatedNumber from "@/components/animated-number";

export default function TreasuryPage() {
  const { isConnected } = useAccount();
  const config = useConfig();
  const [donateAmount, setDonateAmount] = useState("");
  const [donateError, setDonateError] = useState<string | null>(null);
  const [donateSuccess, setDonateSuccess] = useState(false);

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: CONTRACTS.treasury.address,
    abi: CONTRACTS.treasury.abi,
    functionName: "getBalance",
  });

  const { data: totalDonated, refetch: refetchTotal } = useReadContract({
    address: CONTRACTS.treasury.address,
    abi: CONTRACTS.treasury.abi,
    functionName: "totalDonated",
  });

  const { writeContractAsync, isPending } = useWriteContract();

  const handleDonate = async () => {
    if (!donateAmount) return;
    setDonateError(null);
    setDonateSuccess(false);
    try {
      const tx = await writeContractAsync({
        address: CONTRACTS.treasury.address,
        abi: CONTRACTS.treasury.abi,
        functionName: "deposit",
        value: parseEther(donateAmount),
      });
      await waitForTransactionReceipt(config, { hash: tx });
      setDonateAmount("");
      setDonateSuccess(true);
      // 刷新统计数字（滚动动画会从旧值滚到新值）
      refetchBalance();
      refetchTotal();
      setTimeout(() => setDonateSuccess(false), 4000);
    } catch (e) {
      const msg = (e as { shortMessage?: string }).shortMessage ?? "交易失败";
      setDonateError(
        msg.toLowerCase().includes("rejected")
          ? "已在钱包中取消"
          : `交易失败：${msg}`
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-20 pb-8">
      {/* ===== Hero ===== */}
      <div className="relative text-center mb-20 animate-fade-up">
        {/* 向日葵（几何版） */}
        <span
          aria-hidden
          className="absolute right-[6%] lg:right-[12%] -top-10 block sm:block select-none"
        >
          <img src="/logo/flower-sunflower.svg" alt="" width={120} height={120} className="w-20 sm:w-24 lg:w-28 animate-bloom-right animate-delay-2 opacity-90" />
        </span>
        <div className="mb-6">
          <span className="section-label">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Monad 上的链上公益协议
          </span>
        </div>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.12] mb-8">
          让善意
          <span className="block text-gradient-brand">生根发芽</span>
        </h1>
        {/* 口号 Slogan */}
        <div className="inline-flex flex-col items-center gap-1.5 mb-10 px-7 py-4 rounded-2xl border border-emerald-400/[0.18] bg-emerald-400/[0.05] backdrop-blur-sm animate-fade-up animate-delay-1">
          <span className="text-sm sm:text-base text-emerald-100/80 tracking-[0.08em]">
            在 Monad，看见 Crypto 的力量
          </span>
          <span className="font-display text-2xl sm:text-3xl font-bold text-gradient-brand leading-snug">
            因为看见，所以发生
          </span>
        </div>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed mb-10">
          每一份善意都是一颗种子，我们保证它落在泥土里。
          <br />
          <span className="text-zinc-300 font-medium">社区决策 · 代码执行 · AI 护航 · 链上记录</span>
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="#donate" className="btn-primary">
            立即捐赠
            <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
          </Link>
          <Link href="/explore" className="btn-ghost">
            浏览提案
          </Link>
        </div>
      </div>

      {/* ===== Stats ===== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-20">
        <div className="glass glass-hover p-7 text-center animate-fade-up animate-delay-1">
          <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-3">
            国库余额
          </div>
          <div className="num text-4xl font-semibold text-gradient-brand mb-1">
            {balance != null ? (
              <AnimatedNumber value={Number(formatEther(balance as bigint))} />
            ) : (
              "—"
            )}
          </div>
          <div className="text-xs text-zinc-500">MON · 实时链上数据</div>
        </div>
        <div className="glass glass-hover p-7 text-center animate-fade-up animate-delay-2">
          <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-3">
            累计捐赠
          </div>
          <div className="num text-4xl font-semibold text-gradient-brand mb-1">
            {totalDonated != null ? (
              <AnimatedNumber value={Number(formatEther(totalDonated as bigint))} />
            ) : (
              "—"
            )}
          </div>
          <div className="text-xs text-zinc-500">MON · 自协议上线以来</div>
        </div>
        <div className="glass glass-hover p-7 text-center animate-fade-up animate-delay-3">
          <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-3">
            治理模式
          </div>
          <div className="text-4xl font-bold text-gradient-brand mb-1">DAO</div>
          <div className="text-xs text-zinc-500">一币一票 · 社区共同治理</div>
        </div>
      </div>

      {/* ===== Donate ===== */}
      <div
        id="donate"
        className="max-w-lg mx-auto gradient-border glass p-8 mb-20 animate-fade-up"
      >
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-xl font-semibold">捐赠 MON</h3>
          <span className="text-[10px] uppercase tracking-[0.15em] bg-emerald-400/[0.08] border border-emerald-400/[0.2] text-emerald-300 rounded-full px-2 py-0.5">
            1 MON = 100 BLM
          </span>
        </div>
        <p className="text-sm text-zinc-500 mb-6">
          捐款进入金库合约，自动铸造 BLM 治理代币，获得社区投票权。
        </p>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={donateAmount}
              onChange={(e) => setDonateAmount(e.target.value)}
              className="input num !pr-14"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-500">
              MON
            </span>
          </div>
          <button
            onClick={handleDonate}
            disabled={!isConnected || !donateAmount || isPending}
            className="btn-primary shrink-0"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
                交易确认中…
              </>
            ) : (
              "捐赠"
            )}
          </button>
        </div>
        {donateSuccess && (
          <div className="mt-4 flex items-center gap-2 text-sm text-emerald-300 bg-emerald-400/[0.08] border border-emerald-400/[0.2] rounded-lg px-3 py-2 animate-fade-up">
            <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} />
            捐赠成功 · BLM 已铸入你的钱包 · 统计已更新
          </div>
        )}
        {donateError && (
          <div className="mt-4 text-sm text-red-400 bg-red-400/[0.08] border border-red-400/[0.2] rounded-lg px-3 py-2 animate-fade-up">
            {donateError}
          </div>
        )}
        {!isConnected && (
          <p className="text-xs text-zinc-600 mt-3">连接钱包后即可捐赠</p>
        )}
      </div>

      {/* ===== 价值主张 ===== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {[
          {
            icon: Scale,
            title: "社区治理",
            desc: "DAO 投票决定资金流向，一币一票，公开计票，无人可以独断。",
          },
          {
            icon: Bot,
            title: "AI 护航",
            desc: "AI 公益审计官逐案审查预算与里程碑，防骗捐、防资金滥用。",
          },
          {
            icon: ShieldCheck,
            title: "全链透明",
            desc: "从捐赠到拨付全链路链上可查，里程碑达标才释放资金。",
          },
        ].map((f, i) => (
          <div
            key={i}
            className="glass glass-hover p-6 animate-fade-up"
            style={{ animationDelay: `${0.15 * i}s` }}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-400/[0.08] border border-emerald-400/[0.18] flex items-center justify-center mb-4">
              <f.icon className="w-5 h-5 text-emerald-300" strokeWidth={2} />
            </div>
            <h3 className="font-semibold mb-2">{f.title}</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
