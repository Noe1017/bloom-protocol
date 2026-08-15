"use client";

import { useState } from "react";
import { Bot, Zap, AlertTriangle, CheckCircle2 } from "lucide-react";

interface AuditReport {
  score: number;
  verdict: "建议支持" | "谨慎观察" | "强烈建议拒绝";
  budget: { level: string; comment: string };
  verifiability: { level: string; comment: string };
  risk: { level: string; comment: string };
  summary: string;
  highlights: string[];
}

interface AIAuditCardProps {
  title: string;
  description: string;
  amount: number;
  milestones: { name: string; amount: number }[];
  reportHash?: string | null; // 链上锚定的哈希（真实链上提案时传入）
  onAnchored?: (reportHash: string, report: AuditReport) => void;
}

const levelStyles: Record<string, string> = {
  合理: "text-emerald-300 bg-emerald-400/[0.08] border-emerald-400/[0.25]",
  可验证: "text-emerald-300 bg-emerald-400/[0.08] border-emerald-400/[0.25]",
  低风险: "text-emerald-300 bg-emerald-400/[0.08] border-emerald-400/[0.25]",
  偏高: "text-amber-300 bg-amber-400/[0.08] border-amber-400/[0.25]",
  偏低: "text-amber-300 bg-amber-400/[0.08] border-amber-400/[0.25]",
  部分可验证: "text-amber-300 bg-amber-400/[0.08] border-amber-400/[0.25]",
  中风险: "text-amber-300 bg-amber-400/[0.08] border-amber-400/[0.25]",
  无法判断: "text-amber-300 bg-amber-400/[0.08] border-amber-400/[0.25]",
  无法验证: "text-red-300 bg-red-400/[0.08] border-red-400/[0.25]",
  高风险: "text-red-300 bg-red-400/[0.08] border-red-400/[0.25]",
};

const verdictStyles: Record<string, string> = {
  建议支持: "bg-emerald-400/[0.1] text-emerald-300 border-emerald-400/[0.3]",
  谨慎观察: "bg-amber-400/[0.1] text-amber-300 border-amber-400/[0.3]",
  强烈建议拒绝: "bg-red-400/[0.1] text-red-300 border-red-400/[0.3]",
};

export default function AIAuditCard({
  title,
  description,
  amount,
  milestones,
  reportHash,
  onAnchored,
}: AIAuditCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [anchoring, setAnchoring] = useState(false);
  const [anchored, setAnchored] = useState<string | null>(reportHash ?? null);

  const runAudit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, amount, milestones }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "审计失败");
      }
      setReport(data.report);
      // 链上提案：审计完成后可锚定
      if (onAnchored) {
        setAnchoring(true);
        try {
          await onAnchored(data.reportHash, data.report);
          setAnchored(data.reportHash);
        } finally {
          setAnchoring(false);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "审计失败");
    } finally {
      setLoading(false);
    }
  };

  const scoreColor =
    report && report.score >= 70
      ? "text-emerald-300"
      : report && report.score >= 40
      ? "text-amber-300"
      : "text-red-400";

  return (
    <div className="relative overflow-hidden rounded-2xl bg-violet-400/[0.04] border border-violet-400/[0.16] p-6">
      {/* 顶部光带 */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent" />
      <div className="absolute -top-16 right-0 w-48 h-48 bg-violet-500/[0.06] blur-3xl rounded-full pointer-events-none" />

      <div className="flex items-center gap-2.5 mb-5">
        <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center shadow-[0_0_20px_-4px_rgba(167,139,250,0.5)]">
          <Bot className="w-4 h-4 text-white" strokeWidth={2.2} />
        </span>
        <div>
          <h2 className="font-semibold">AI 公益审计官</h2>
          <p className="text-[11px] text-zinc-500">
            链下推理 · 结果锚定上链 · 防骗捐
          </p>
        </div>
        <span className="ml-auto text-[10px] uppercase tracking-[0.15em] text-violet-300/70 border border-violet-400/[0.25] bg-violet-400/[0.06] rounded-full px-2.5 py-1">
          AI Audit
        </span>
      </div>

      {!report && !loading && !error && (
        <div className="text-center py-5">
          <p className="text-sm text-zinc-400 mb-5 leading-relaxed">
            提交提案后，AI 审计官将自动分析预算、里程碑与风险，
            <br />
            帮助社区识别骗捐与资金滥用。
          </p>
          <button
            onClick={runAudit}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-500 to-purple-500 text-white shadow-[0_0_24px_-4px_rgba(167,139,250,0.5)] hover:shadow-[0_0_32px_-2px_rgba(167,139,250,0.65)] hover:brightness-110 active:scale-[0.98] transition-all duration-200"
          >
            <Zap className="w-4 h-4" strokeWidth={2.2} />
            开始 AI 审计
          </button>
        </div>
      )}

      {loading && (
        <div className="text-center py-7">
          <div className="relative w-10 h-10 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-violet-400/20" />
            <div className="absolute inset-0 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
            <span className="absolute inset-0 flex items-center justify-center">
              <Bot className="w-4 h-4 text-violet-300" strokeWidth={2} />
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            {anchoring
              ? "审计完成，正在将报告锚定上链…"
              : "AI 正在审计提案内容…"}
          </p>
          <p className="text-[11px] text-zinc-600 mt-1.5">
            {anchoring ? "等待钱包签名确认" : "预算 · 里程碑 · 风险 · 三维度分析"}
          </p>
        </div>
      )}

      {error && (
        <div className="text-center py-5">
          <p className="text-sm text-red-400 mb-3 inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" strokeWidth={2} />
            {error}
          </p>
          <button
            onClick={runAudit}
            className="text-sm text-violet-400 hover:text-violet-300 transition-colors"
          >
            重试
          </button>
        </div>
      )}

      {report && !loading && (
        <div className="space-y-5">
          {/* 总分 + 结论 */}
          <div className="flex items-center gap-5">
            <div className="text-center shrink-0">
              <div className={`num text-5xl font-semibold ${scoreColor}`}>
                {report.score}
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-600 mt-1">
                综合评分
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span
                className={`inline-block text-sm font-semibold px-3 py-1 rounded-full border ${
                  verdictStyles[report.verdict] || ""
                }`}
              >
                {report.verdict}
              </span>
              <p className="text-sm text-zinc-300 mt-2.5 leading-relaxed">
                {report.summary}
              </p>
            </div>
          </div>

          {/* 三维度 */}
          <div className="space-y-2">
            {[
              { label: "预算合理性", d: report.budget },
              { label: "里程碑可验证性", d: report.verifiability },
              { label: "风险评估", d: report.risk },
            ].map(({ label, d }) => (
              <div
                key={label}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.05]"
              >
                <span className="text-xs text-zinc-500 w-24 shrink-0 pt-0.5">
                  {label}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border shrink-0 font-medium ${
                    levelStyles[d.level] || ""
                  }`}
                >
                  {d.level}
                </span>
                <span className="text-xs text-zinc-400 leading-relaxed">
                  {d.comment}
                </span>
              </div>
            ))}
          </div>

          {/* 关键发现 */}
          {report.highlights && report.highlights.length > 0 && (
            <ul className="space-y-1.5">
              {report.highlights.map((h, i) => (
                <li key={i} className="text-xs text-zinc-400 flex gap-2.5 items-center">
                  <span className="w-1 h-1 rounded-full bg-violet-400 shrink-0" />
                  {h}
                </li>
              ))}
            </ul>
          )}

          {/* 上链状态 */}
          <div className="flex items-center gap-2 text-xs pt-3 border-t border-white/[0.06]">
            {anchored ? (
              <>
                <span className="text-emerald-400 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                  报告已锚定上链
                </span>
                <span className="num text-zinc-600 truncate flex-1">
                  {anchored.slice(0, 20)}…
                </span>
              </>
            ) : anchoring ? (
              <span className="text-amber-300">⏳ 正在锚定上链…</span>
            ) : (
              <span className="text-zinc-600">
                此报告由链下 AI 生成，锚定上链后不可篡改
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
