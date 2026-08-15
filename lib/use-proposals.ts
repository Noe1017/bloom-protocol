"use client";

// 链上提案数据层 —— ProposalManager 是唯一数据源
// 前端所有展示数据（标题/描述/金额/票数/里程碑/状态）都从这里读取
// demo-data.ts 只保留链上没有的「展示附加信息」（如受益方名称）

import { useMemo } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import { formatEther } from "viem";
import { CONTRACTS } from "./contracts";

export const MONAD_CHAIN_ID = 10143;

// getProposal(uint256) 返回完整 struct（含里程碑），viem 解码为具名对象：
// 注意：proposals(uint256) 自动 getter 不返回数组字段（里程碑），必须用 getProposal
export interface RawProposal {
  id: bigint;
  proposer: `0x${string}`;
  title: string;
  description: string;
  amount: bigint; // MON, wei
  beneficiary: `0x${string}`;
  aiReportHash: `0x${string}`; // bytes32
  createdAt: bigint; // s
  votingEnds: bigint; // s
  votesFor: bigint; // BLM 加权
  votesAgainst: bigint;
  status: number; // 0=投票中 1=已通过 2=已驳回 3=已执行 4=已取消
  milestonePool: `0x${string}`;
  milestoneNames: readonly string[];
  milestoneAmounts: readonly bigint[]; // wei
}

export interface OnchainProposal {
  id: number;
  proposer: `0x${string}`;
  title: string;
  description: string;
  amount: bigint;
  beneficiary: `0x${string}`;
  aiReportHash: `0x${string}`;
  createdAt: number;
  votingEnds: number;
  votesFor: bigint;
  votesAgainst: bigint;
  status: number;
  milestonePool: `0x${string}`;
  milestoneNames: string[];
  milestoneAmounts: bigint[];
}

// 合约 Status 枚举 → 展示元信息
export const STATUS_META: Record<
  number,
  { label: string; badge: string; dot: string }
> = {
  0: {
    label: "投票中",
    badge: "bg-blue-400/[0.08] text-blue-300 border-blue-400/[0.25]",
    dot: "bg-blue-400",
  },
  1: {
    label: "已通过",
    badge: "bg-emerald-400/[0.08] text-emerald-300 border-emerald-400/[0.25]",
    dot: "bg-emerald-400",
  },
  2: {
    label: "已驳回",
    badge: "bg-red-400/[0.08] text-red-300 border-red-400/[0.25]",
    dot: "bg-red-400",
  },
  3: {
    label: "已执行",
    badge: "bg-violet-400/[0.08] text-violet-300 border-violet-400/[0.25]",
    dot: "bg-violet-400",
  },
  4: {
    label: "已取消",
    badge: "bg-zinc-400/[0.08] text-zinc-400 border-zinc-400/[0.25]",
    dot: "bg-zinc-500",
  },
};

export const ZERO_HASH = `0x${"0".repeat(64)}` as `0x${string}`;

export function mapProposal(raw: RawProposal): OnchainProposal {
  return {
    id: Number(raw.id),
    proposer: raw.proposer,
    title: raw.title,
    description: raw.description,
    amount: raw.amount,
    beneficiary: raw.beneficiary,
    aiReportHash: raw.aiReportHash,
    createdAt: Number(raw.createdAt),
    votingEnds: Number(raw.votingEnds),
    votesFor: raw.votesFor,
    votesAgainst: raw.votesAgainst,
    status: raw.status,
    milestonePool: raw.milestonePool,
    milestoneNames: [...raw.milestoneNames],
    milestoneAmounts: [...raw.milestoneAmounts],
  };
}

/** MON（wei）→ 简洁展示字符串（去掉多余的 .0） */
export function formatMon(wei: bigint): string {
  const s = formatEther(wei);
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/** 地址截断：0xAb12…3Cd4 */
export const truncateAddr = (addr: string, head = 6, tail = 4): string =>
  `${addr.slice(0, head + 2)}…${addr.slice(-tail)}`;

/** 剩余投票时间：X 天 X 小时 / 已结束 */
export function formatTimeLeft(votingEnds: number): string {
  const diff = votingEnds - Math.floor(Date.now() / 1000);
  if (diff <= 0) return "已结束";
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  if (days > 0) return `${days} 天 ${hours} 小时`;
  return `${hours} 小时`;
}

const pmAddress = CONTRACTS.proposalManager.address;
const pmAbi = CONTRACTS.proposalManager.abi;

/** 链上提案总数 */
export function useProposalCount() {
  return useReadContract({
    address: pmAddress,
    abi: pmAbi,
    functionName: "proposalCount",
    chainId: MONAD_CHAIN_ID,
  });
}

/** 读取全部链上提案（按 id 升序） */
export function useAllProposals() {
  const countQuery = useProposalCount();
  const count = countQuery.data ? Number(countQuery.data) : 0;

  // 依赖 count，用 useMemo 稳定引用
  const contracts = useMemo(() => {
    if (count === 0) return [];
    return Array.from({ length: count }, (_, i) => ({
      address: pmAddress,
      abi: pmAbi,
      functionName: "getProposal",
      args: [BigInt(i + 1)],
      chainId: MONAD_CHAIN_ID,
    }));
  }, [count]);

  const listQuery = useReadContracts({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    contracts: contracts as any,
  });

  const proposals = useMemo(() => {
    if (!listQuery.data) return [];
    const out: OnchainProposal[] = [];
    for (const item of listQuery.data) {
      if (!item.result) continue; // 公共 RPC 偶发空结果，跳过该条
      out.push(mapProposal(item.result as unknown as RawProposal));
    }
    return out;
  }, [listQuery.data]);

  return {
    proposals,
    isLoading: countQuery.isLoading || listQuery.isLoading,
    isError: countQuery.isError || listQuery.isError,
    refetch: () => {
      countQuery.refetch();
      listQuery.refetch();
    },
  };
}

/** 读取单个链上提案（getProposal 返回完整 struct，含里程碑） */
export function useProposal(id: number) {
  return useReadContract({
    address: pmAddress,
    abi: pmAbi,
    functionName: "getProposal",
    args: [BigInt(id)],
    chainId: MONAD_CHAIN_ID,
    query: { enabled: Number.isInteger(id) && id > 0 },
  });
}
