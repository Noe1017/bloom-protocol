"use client";

import { useState } from "react";
import { Search, CheckCircle2, ChevronDown, ChevronRight } from "lucide-react";

interface TraceNode {
  level: number;
  address: string;
  label: string;
  action: string;
  children: TraceNode[];
}

const DEMO_TRACE: TraceNode[] = [
  {
    level: 0,
    address: "0xDonorXy9",
    label: "捐赠者 #1",
    action: "捐赠 1 MON",
    children: [
      {
        level: 1,
        address: "Treasury",
        label: "Bloom 国库",
        action: "累计持有 12.5 MON",
        children: [
          {
            level: 2,
            address: "提案 #1",
            label: "云南小学操场",
            action: "收到拨款 5 MON",
            children: [
              {
                level: 3,
                address: "里程碑 #1",
                label: "第一阶段",
                action: "2 MON 锁定 → 已拨付",
                children: [
                  {
                    level: 4,
                    address: "白河小学",
                    label: "白河小学",
                    action: "收到 2 MON — 已确认",
                    children: [],
                  },
                ],
              },
              {
                level: 3,
                address: "里程碑 #2",
                label: "第二阶段",
                action: "3 MON 等待验收",
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
];

function TreeNode({ node, depth = 0 }: { node: TraceNode; depth?: number }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;
  const allChildrenAreLeaves = node.children.length > 0 && node.children.every((c) => c.children.length === 0);

  return (
    <div className="ml-0">
      <div
        className={`flex items-center gap-3 py-3.5 px-4 rounded-xl border transition-colors ${
          depth === 0
            ? "bg-emerald-400/[0.06] border-emerald-400/[0.18]"
            : depth === 1
              ? "bg-white/[0.03] border-white/[0.07]"
              : "bg-white/[0.02] border-white/[0.05]"
        }`}
        style={{ marginLeft: `${depth * 24}px` }}
      >
        <div
          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
            allChildrenAreLeaves
              ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
              : hasChildren
                ? "bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.5)]"
                : "bg-zinc-600"
          }`}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="num text-xs text-emerald-300/90">{node.address}</span>
            <span className="text-xs text-zinc-500">— {node.label}</span>
          </div>
        </div>
        <div className="num text-xs text-zinc-400 shrink-0 inline-flex items-center gap-1.5">
          {allChildrenAreLeaves && (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2.2} />
          )}
          {node.action}
        </div>
        {hasChildren && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-zinc-600 hover:text-zinc-300 w-6 h-6 rounded-lg bg-white/[0.03] border border-white/[0.06] transition-colors shrink-0 flex items-center justify-center"
          >
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.4} />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.4} />
            )}
          </button>
        )}
      </div>
      {hasChildren &&
        expanded &&
        node.children.map((child, i) => (
          <TreeNode key={i} node={child} depth={depth + 1} />
        ))}
    </div>
  );
}

function buildFlatTrace(node: TraceNode, depth: number = 0): (TraceNode & { depth: number })[] {
  const result = [{ ...node, depth }];
  if (node.children) {
    for (const child of node.children) {
      result.push(...buildFlatTrace(child, depth + 1));
    }
  }
  return result;
}

export default function TrackerPage() {
  const [searchAddress, setSearchAddress] = useState("");
  const flatTrace = buildFlatTrace(DEMO_TRACE[0]);

  return (
    <div className="max-w-4xl mx-auto px-4 pt-16 pb-8">
      <div className="mb-10 animate-fade-up">
        <div className="mb-4">
          <span className="section-label">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Fund Trace
          </span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-3">
          资金<span className="text-gradient-brand">追踪</span>
        </h1>
        <p className="text-zinc-500">
          追踪每一笔 MON 从捐赠者到受益人的完整链路。零信任，全验证。
        </p>
      </div>

      {/* Search */}
      <div className="glass p-6 mb-8 animate-fade-up animate-delay-1">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-600 absolute left-4 top-1/2 -translate-y-1/2" strokeWidth={2} />
            <input
              type="text"
              placeholder="输入地址或提案 ID…"
              value={searchAddress}
              onChange={(e) => setSearchAddress(e.target.value)}
              className="input num !pl-11"
            />
          </div>
          <button className="btn-primary shrink-0">追踪</button>
        </div>
      </div>

      {/* Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 animate-fade-up animate-delay-2">
        <div className="glass p-6 border-red-400/[0.15]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-red-300">传统慈善</h3>
            <span className="text-[10px] uppercase tracking-[0.15em] text-red-400/70 border border-red-400/20 rounded-full px-2 py-0.5">
              Legacy
            </span>
          </div>
          <div className="num text-3xl font-semibold text-red-400 mb-2">~35%</div>
          <div className="text-xs text-zinc-500 leading-relaxed">
            捐赠者 → 基金会 (10%) → 省级 (15%) → 地方 (10%) → 受益人
            <br />
            <span className="text-zinc-600">层层截留 · 无迹可查</span>
          </div>
        </div>
        <div className="glass gradient-border p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-emerald-300">Bloom 协议</h3>
            <span className="text-[10px] uppercase tracking-[0.15em] text-emerald-300/80 border border-emerald-400/25 rounded-full px-2 py-0.5">
              On-chain
            </span>
          </div>
          <div className="num text-3xl font-semibold text-gradient-brand mb-2">~0.01%</div>
          <div className="text-xs text-zinc-500 leading-relaxed">
            捐赠者 → 智能合约 → 受益人
            <br />
            <span className="text-emerald-400/70">仅 Gas 费 · 全程链上可查</span>
          </div>
        </div>
      </div>

      {/* Tree */}
      <div className="glass p-6 animate-fade-up animate-delay-3">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold">实时追踪 — 提案 #1</h2>
          <span className="num text-[11px] text-zinc-600">{flatTrace.length} 个链路节点</span>
        </div>
        <div className="space-y-2">
          {DEMO_TRACE.map((node, i) => (
            <TreeNode key={i} node={node} />
          ))}
        </div>
      </div>
    </div>
  );
}
