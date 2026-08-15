"use client";

import { useState } from "react";
import { useAccount, useReadContract, useReadContracts, useWriteContract, useConfig } from "wagmi";
import { formatEther } from "viem";
import { Sparkles, ShieldCheck, Loader2, CheckCircle2, Send, Landmark, Crown } from "lucide-react";
import { CONTRACTS } from "@/lib/contracts";
import { MONAD_CHAIN_ID } from "@/lib/use-proposals";
import { waitForTransactionReceipt } from "wagmi/actions";

// 三层 NFT 定义（与合约 BloomCertificate 一致）
const TIERS = [
  {
    id: 1,
    name: "种子",
    en: "Seed",
    emoji: "🌱",
    priceLabel: "0.05 MON",
    weightLabel: "500 BLM",
    supply: 1000,
    desc: "善意的第一颗种子。每一枚都记录一次真实的捐赠。",
    accent: "from-lime-400/20 to-emerald-400/10 border-lime-400/30",
    glow: "shadow-[0_0_30px_-8px_rgba(163,230,53,0.35)]",
  },
  {
    id: 2,
    name: "嫩芽",
    en: "Sprout",
    emoji: "🌿",
    priceLabel: "0.5 MON",
    weightLabel: "2,500 BLM",
    supply: 200,
    desc: "善意破土而出。持有者获得 5 倍于种子的治理权重。",
    accent: "from-emerald-400/20 to-teal-400/10 border-emerald-400/30",
    glow: "shadow-[0_0_30px_-8px_rgba(52,211,153,0.35)]",
  },
  {
    id: 3,
    name: "绽放",
    en: "Bloom",
    emoji: "🌻",
    priceLabel: "2 MON",
    weightLabel: "10,000 BLM",
    supply: 50,
    desc: "善意的全盛绽放。仅 50 枚，可购得的最高治理权重。",
    accent: "from-amber-400/20 to-yellow-400/10 border-amber-400/30",
    glow: "shadow-[0_0_36px_-8px_rgba(251,191,36,0.4)]",
  },
];

export default function CertificatesPage() {
  const { address, isConnected } = useAccount();
  const config = useConfig();
  const { writeContractAsync, isPending } = useWriteContract();
  const [mintTier, setMintTier] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<number | null>(null);

  // 转让状态
  const [transferTier, setTransferTier] = useState<number | null>(null);
  const [transferTo, setTransferTo] = useState("");
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferSuccess, setTransferSuccess] = useState(false);

  const cert = CONTRACTS.bloomCertificate;

  // 链上档位数据
  const { data: tiersData, refetch: refetchTiers } = useReadContracts({
    contracts: TIERS.map((t) => ({
      address: cert.address,
      abi: cert.abi,
      functionName: "tiers",
      args: [BigInt(t.id)],
      chainId: MONAD_CHAIN_ID,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any,
  });

  // 累计筹资 + 我的持有
  const { data: totalRaised, refetch: refetchRaised } = useReadContract({
    address: cert.address,
    abi: cert.abi,
    functionName: "totalRaised",
    chainId: MONAD_CHAIN_ID,
  });

  const { data: holdings, refetch: refetchHoldings } = useReadContracts({
    contracts: TIERS.map((t) => ({
      address: cert.address,
      abi: cert.abi,
      functionName: "balanceOf",
      args: [address ?? "0x0000000000000000000000000000000000000000", BigInt(t.id)],
      chainId: MONAD_CHAIN_ID,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any,
  });

  // 我的治理权重
  const { data: myPower, refetch: refetchPower } = useReadContract({
    address: cert.address,
    abi: cert.abi,
    functionName: "votingPowerOf",
    args: [address ?? "0x0000000000000000000000000000000000000000"],
    chainId: MONAD_CHAIN_ID,
  });

  // ===== 金葵（终极荣誉）=====
  const award = CONTRACTS.bloomAward;
  const [awardTo, setAwardTo] = useState("");
  const [awardPending, setAwardPending] = useState(false);
  const [awardError, setAwardError] = useState<string | null>(null);
  const [awardSuccess, setAwardSuccess] = useState(false);

  const { data: awardedCount, refetch: refetchAwarded } = useReadContract({
    address: award.address,
    abi: award.abi,
    functionName: "totalAwarded",
    chainId: MONAD_CHAIN_ID,
  });
  const { data: goldBalance, refetch: refetchGold } = useReadContract({
    address: award.address,
    abi: award.abi,
    functionName: "balanceOf",
    args: [address ?? "0x0000000000000000000000000000000000000000", 1n],
    chainId: MONAD_CHAIN_ID,
  });
  const { data: awardOwner } = useReadContract({
    address: award.address,
    abi: award.abi,
    functionName: "owner",
    chainId: MONAD_CHAIN_ID,
  });

  const isAwardOwner =
    isConnected &&
    typeof awardOwner === "string" &&
    typeof address === "string" &&
    awardOwner.toLowerCase() === address.toLowerCase();

  const handleAward = async () => {
    setAwardError(null);
    setAwardSuccess(false);
    if (!awardTo.startsWith("0x") || awardTo.length !== 42) {
      setAwardError("请输入合法的 0x 地址");
      return;
    }
    setAwardPending(true);
    try {
      const tx = await writeContractAsync({
        address: award.address,
        abi: award.abi,
        functionName: "award",
        args: [awardTo as `0x${string}`],
        chainId: MONAD_CHAIN_ID,
      });
      await waitForTransactionReceipt(config, { hash: tx, chainId: MONAD_CHAIN_ID });
      setAwardSuccess(true);
      setAwardTo("");
      refetchAwarded();
      refetchGold();
      setTimeout(() => setAwardSuccess(false), 4000);
    } catch (e) {
      const msg = (e as { shortMessage?: string }).shortMessage ?? "交易失败";
      setAwardError(msg.toLowerCase().includes("rejected") ? "已在钱包中取消" : `授予失败：${msg}`);
    } finally {
      setAwardPending(false);
    }
  };

  const getTier = (i: number) => {
    const raw = tiersData?.[i]?.result as unknown as
      | [bigint, bigint, bigint, bigint]
      | undefined;
    if (!raw) return { price: 0n, maxSupply: 0n, minted: 0n, voteWeight: 0n };
    return { price: raw[0], maxSupply: raw[1], minted: raw[2], voteWeight: raw[3] };
  };

  const myBalance = (tierId: number) => {
    const raw = holdings?.find((_, i) => TIERS[i].id === tierId)?.result;
    return typeof raw === "bigint" ? raw : 0n;
  };

  const handleMint = async (tierId: number, price: bigint) => {
    setError(null);
    setSuccess(null);
    setMintTier(tierId);
    try {
      const tx = await writeContractAsync({
        address: cert.address,
        abi: cert.abi,
        functionName: "mint",
        args: [BigInt(tierId)],
        value: price,
        chainId: MONAD_CHAIN_ID,
      });
      await waitForTransactionReceipt(config, { hash: tx, chainId: MONAD_CHAIN_ID });
      setSuccess(tierId);
      refetchTiers();
      refetchRaised();
      refetchHoldings();
      refetchPower();
      setTimeout(() => setSuccess(null), 5000);
    } catch (e) {
      const msg = (e as { shortMessage?: string }).shortMessage ?? "交易失败";
      setError(msg.toLowerCase().includes("rejected") ? "已在钱包中取消" : `交易失败：${msg}`);
    } finally {
      setMintTier(null);
    }
  };

  const handleTransfer = async (tierId: number) => {
    setTransferError(null);
    setTransferSuccess(false);
    if (!transferTo.startsWith("0x") || transferTo.length !== 42) {
      setTransferError("请输入合法的 0x 地址");
      return;
    }
    if (myBalance(tierId) < 1n) {
      setTransferError("你没有该档位的花信");
      return;
    }
    setTransferTier(tierId);
    try {
      const tx = await writeContractAsync({
        address: cert.address,
        abi: cert.abi,
        functionName: "safeTransferFrom",
        args: [address, transferTo as `0x${string}`, BigInt(tierId), 1n, "0x"],
        chainId: MONAD_CHAIN_ID,
      });
      await waitForTransactionReceipt(config, { hash: tx, chainId: MONAD_CHAIN_ID });
      setTransferSuccess(true);
      setTransferTo("");
      refetchHoldings();
      refetchPower();
      setTimeout(() => setTransferSuccess(false), 4000);
    } catch (e) {
      const msg = (e as { shortMessage?: string }).shortMessage ?? "交易失败";
      setTransferError(msg.toLowerCase().includes("rejected") ? "已在钱包中取消" : `转让失败：${msg}`);
    } finally {
      setTransferTier(null);
    }
  };

  const totalMyHoldings = TIERS.reduce((sum, t) => sum + myBalance(t.id), 0n);

  return (
    <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
      {/* ===== Hero ===== */}
      <div className="relative text-center mb-14 animate-fade-up">
        <div className="mb-4">
          <span className="section-label">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            On-chain · Monad Testnet
          </span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-3">
          <span className="text-gradient-brand">花信</span>
        </h1>
        <p className="text-zinc-500 max-w-2xl mx-auto leading-relaxed">
          风有信，花不误。限量 NFT，每一枚都是一次真实的捐赠——购买资金全额进入国库，持有 NFT 获得 DAO 治理权重。
        </p>
      </div>

      {/* ===== 累计筹资 Banner ===== */}
      <div className="glass p-5 mb-10 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-400/[0.08] border border-emerald-400/[0.25] flex items-center justify-center">
            <Landmark className="w-5 h-5 text-emerald-300" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-xs text-zinc-500">花信累计筹资</p>
            <p className="num text-2xl font-semibold text-emerald-300">
              {typeof totalRaised === "bigint" ? formatEther(totalRaised) : "—"} MON
            </p>
          </div>
        </div>
        <p className="text-xs text-zinc-500 text-center sm:text-right max-w-xs">
          这些 MON 已全额进入国库，等待社区投票投向真实公益项目
        </p>
      </div>

      {/* ===== 三层卡片 ===== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
        {TIERS.map((t, idx) => {
          const { price, maxSupply, minted } = getTier(idx);
          const soldOut = minted >= maxSupply;
          const remaining = maxSupply - minted;
          const mining = mintTier === t.id;
          const justMinted = success === t.id;
          return (
            <div
              key={t.id}
              className={`relative glass p-6 rounded-2xl border bg-gradient-to-b ${t.accent} ${t.glow} flex flex-col animate-fade-up`}
              style={{ animationDelay: `${0.08 * idx}s` }}
            >
              {t.id === 3 && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] px-2.5 py-0.5 rounded-full bg-amber-400/[0.12] border border-amber-400/[0.35] text-amber-300 font-medium">
                  仅 {t.supply} 枚
                </span>
              )}
              <div className="flex items-center justify-between mb-4">
                <span className="text-4xl select-none">{t.emoji}</span>
                <div className="text-right">
                  <p className="font-display text-lg font-semibold">{t.name}</p>
                  <p className="text-[11px] text-zinc-500 uppercase tracking-wider">{t.en}</p>
                </div>
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed mb-5 flex-1">{t.desc}</p>
              <div className="space-y-2 text-sm mb-5">
                <div className="flex justify-between">
                  <span className="text-zinc-500">价格</span>
                  <span className="num font-medium">{t.priceLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">治理权重</span>
                  <span className="num font-medium text-emerald-300">{t.weightLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">剩余</span>
                  <span className="num font-medium">
                    {remaining.toString()} / {t.supply}
                  </span>
                </div>
              </div>
              {isConnected ? (
                <button
                  onClick={() => handleMint(t.id, price)}
                  disabled={mining || soldOut || price === 0n}
                  className="btn-primary w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {mining ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.4} />
                      铸造中…
                    </>
                  ) : justMinted ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2.4} />
                      铸造成功
                    </>
                  ) : soldOut ? (
                    "已售罄"
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" strokeWidth={2.4} />
                      铸造 {t.name}花信
                    </>
                  )}
                </button>
              ) : (
                <button disabled className="btn-ghost w-full justify-center">
                  连接钱包后铸造
                </button>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="glass border border-red-400/[0.25] p-4 mb-6 text-sm text-red-300 animate-fade-up">
          {error}
        </div>
      )}

      {/* ===== 金葵 · 终极荣誉 ===== */}
      <div className="mb-14 animate-fade-up">
        <div className="glass rounded-2xl overflow-hidden border border-amber-400/[0.18]">
          <div className="grid grid-cols-1 md:grid-cols-5">
            {/* 画作 */}
            <div className="md:col-span-2 relative">
              <img
                src="/nft/sunflowers.jpg"
                alt="金葵 · 梵高《向日葵》(1888)"
                className="w-full h-full object-cover aspect-[4/3] md:aspect-auto md:min-h-[340px]"
              />
              <span className="absolute bottom-3 left-3 text-[10px] px-2.5 py-1 rounded-full bg-[#050607]/70 border border-amber-400/30 text-amber-200/90 backdrop-blur">
                梵高《向日葵》1888 · 公有领域
              </span>
            </div>
            {/* 信息 */}
            <div className="md:col-span-3 p-6 sm:p-8 flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-400/[0.12] border border-amber-400/[0.35] text-amber-300 font-medium">
                  终极荣誉 · 非卖品
                </span>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.1] text-zinc-400 num">
                  已授予 {typeof awardedCount === "bigint" ? awardedCount.toString() : "—"} / 24
                </span>
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight mb-1">金葵</h2>
              <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-4">Golden Bloom</p>
              <p className="text-sm text-zinc-400 leading-relaxed mb-5 max-w-md">
                花信的终点。金葵不售卖，只授予——授予对公益与社区做出卓越贡献的生态贡献者。
                二十四番花信风，二十四位贡献者，每一位都是善意生态的支柱。
              </p>

              {isAwardOwner ? (
                <div className="mt-auto space-y-2">
                  <div className="flex gap-2">
                    <input
                      value={awardTo}
                      onChange={(e) => setAwardTo(e.target.value)}
                      placeholder="贡献者地址 0x…"
                      className="flex-1 bg-white/[0.04] border border-white/[0.1] rounded-lg px-3 py-2 text-xs num focus:border-amber-400/50 focus:outline-none"
                    />
                    <button
                      onClick={handleAward}
                      disabled={awardPending}
                      className="btn-primary !py-2 !text-xs justify-center disabled:opacity-50"
                    >
                      {awardPending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.4} />
                          授予中…
                        </>
                      ) : (
                        <>
                          <Crown className="w-3.5 h-3.5" strokeWidth={2.2} />
                          授予金葵
                        </>
                      )}
                    </button>
                  </div>
                  {awardError && <p className="text-xs text-red-300">{awardError}</p>}
                  {awardSuccess && <p className="text-xs text-emerald-300">金葵已授予 ✓</p>}
                </div>
              ) : typeof goldBalance === "bigint" && goldBalance > 0n ? (
                <div className="mt-auto flex items-center gap-2 text-sm text-amber-300">
                  <Crown className="w-4 h-4" strokeWidth={2.2} />
                  你已获授金葵，荣誉与善意生态同在
                </div>
              ) : (
                <p className="mt-auto text-xs text-zinc-600">由协议方授予 · 不参与售卖</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===== 我的花信 ===== */}
      {isConnected && (
        <div className="mb-14 animate-fade-up">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight mb-1">我的花信</h2>
              <p className="text-sm text-zinc-500">
                {totalMyHoldings > 0n ? `持有 ${totalMyHoldings} 枚 · ` : "尚未持有任何花信 · "}
                治理权重{" "}
                <span className="num text-emerald-300">
                  {typeof myPower === "bigint" ? formatEther(myPower) : "0"} BLM
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TIERS.map((t, idx) => {
              const bal = myBalance(t.id);
              return (
                <div key={t.id} className="glass p-5 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl select-none">{t.emoji}</span>
                      <div>
                        <p className="text-sm font-semibold">{t.name}花信</p>
                        <p className="text-[11px] text-zinc-600 num">× {bal.toString()}</p>
                      </div>
                    </div>
                    <span className="text-xs text-zinc-600">治理权 {t.weightLabel}</span>
                  </div>
                  {bal > 0n && transferTier !== t.id ? (
                    <button
                      onClick={() => setTransferTier(t.id)}
                      className="btn-ghost w-full justify-center !py-2 !text-xs"
                    >
                      <Send className="w-3.5 h-3.5" strokeWidth={2.2} />
                      转让
                    </button>
                  ) : bal > 0n && transferTier === t.id ? (
                    <div className="space-y-2">
                      <input
                        value={transferTo}
                        onChange={(e) => setTransferTo(e.target.value)}
                        placeholder="接收地址 0x…"
                        className="w-full bg-white/[0.04] border border-white/[0.1] rounded-lg px-3 py-2 text-xs num focus:border-emerald-400/50 focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleTransfer(t.id)}
                          disabled={transferTier !== null}
                          className="btn-primary flex-1 justify-center !py-2 !text-xs"
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={2.2} />
                          确认转让
                        </button>
                        <button
                          onClick={() => setTransferTier(null)}
                          className="btn-ghost !py-2 !text-xs px-3"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-600 text-center py-1.5">
                      {bal > 0n ? "转让给其他地址" : "铸造后在此展示"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {transferError && (
            <p className="text-sm text-red-300 mt-3">{transferError}</p>
          )}
          {transferSuccess && (
            <p className="text-sm text-emerald-300 mt-3">转让成功 ✓</p>
          )}
        </div>
      )}

      {/* ===== 价值锚说明 ===== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-up">
        {[
          {
            icon: ShieldCheck,
            title: "事实锚",
            desc: "每一枚 NFT 都是一次真实的链上捐赠，元数据不可篡改。溢价买的是已发生的善意。",
          },
          {
            icon: Landmark,
            title: "现金流锚",
            desc: "国库随 NFT 发行持续增长，DAO 治理权背后的真实公益资产同步增值。",
          },
          {
            icon: Sparkles,
            title: "稀缺锚",
            desc: "三档限量共 1,250 枚，绽放档仅 50 枚。稀缺来自规则，而非炒作。",
          },
        ].map((v, i) => (
          <div key={v.title} className="glass p-5 rounded-xl" style={{ animationDelay: `${0.06 * i}s` }}>
            <v.icon className="w-5 h-5 text-emerald-300 mb-3" strokeWidth={2.2} />
            <h3 className="text-sm font-semibold mb-1.5">{v.title}</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">{v.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
