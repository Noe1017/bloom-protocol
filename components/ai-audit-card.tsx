"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Zap,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";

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

// 扫描的三个维度（顺序即动画顺序）
const SCAN_DIMS = ["预算合理性", "里程碑可验证性", "风险评估"];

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

// 结论盖章样式（border-2 + 旋转，模拟盖章效果）
const stampStyles: Record<string, string> = {
  建议支持: "border-emerald-400/60 text-emerald-300 bg-emerald-400/[0.06]",
  谨慎观察: "border-amber-400/60 text-amber-300 bg-amber-400/[0.06]",
  强烈建议拒绝:
    "border-red-400/70 text-red-300 bg-red-400/[0.08] shadow-[0_0_24px_-6px_rgba(248,113,113,0.55)]",
};

const verdictIcons: Record<string, React.ReactNode> = {
  建议支持: <CheckCircle2 className="w-4 h-4" strokeWidth={2.4} />,
  谨慎观察: <AlertTriangle className="w-4 h-4" strokeWidth={2.4} />,
  强烈建议拒绝: <XCircle className="w-4 h-4" strokeWidth={2.4} />,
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
  const [scanStep, setScanStep] = useState(0);
  const [displayScore, setDisplayScore] = useState(0);
  const scanTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const minDelay = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const runAudit = async () => {
    setLoading(true);
    setError(null);
    setReport(null);
    setDisplayScore(0);
    setScanStep(0);
    if (scanTimer.current) clearInterval(scanTimer.current);
    // 扫描动画：三维度每 900ms 点亮一个
    scanTimer.current = setInterval(() => {
      setScanStep((s) => (s < SCAN_DIMS.length ? s + 1 : s));
    }, 900);
    try {
      // 请求与最短扫描时长并行，保证动画完整播放
      const [res] = await Promise.all([
        fetch("/api/audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, description, amount, milestones }),
        }),
        minDelay(SCAN_DIMS.length * 900 + 300),
      ]);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "审计失败");
      }
      if (scanTimer.current) clearInterval(scanTimer.current);
      setScanStep(SCAN_DIMS.length);
      setReport(data.report);
      // 锚定上链（已锚定过则跳过）
      if (onAnchored && !anchored) {
        setAnchoring(true);
        try {
          await onAnchored(data.reportHash, data.report);
          setAnchored(data.reportHash);
        } finally {
          setAnchoring(false);
        }
      }
    } catch (e) {
      if (scanTimer.current) clearInterval(scanTimer.current);
      setError(e instanceof Error ? e.message : "审计失败");
    } finally {
      setLoading(false);
    }
  };

  // 分数滚动动画（easeOutCubic，1.4s）
  // 用 setInterval 而非 rAF：后台标签页 rAF 会被完全冻结导致分数卡在 0
  useEffect(() => {
    if (!report) return;
    const target = report.score;
    const start = performance.now();
    const dur = 1400;
    const iv = setInterval(() => {
      const elapsed = performance.now() - start;
      if (document.hidden) {
        // 后台节流时直接到位，避免分数卡住
        setDisplayScore(target);
        clearInterval(iv);
        return;
      }
      const t = Math.min(elapsed / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(target * eased));
      if (t >= 1) clearInterval(iv);
    }, 30);
    return () => clearInterval(iv);
  }, [report]);

  // 卸载时清理扫描计时器
  useEffect(
    () => () => {
      if (scanTimer.current) clearInterval(scanTimer.current);
    },
    []
  );

  const scoreColor =
    report && report.score >= 70
      ? "text-emerald-300"
      : report && report.score >= 40
      ? "text-amber-300"
      : "text-red-400";
  const isReject = report?.verdict === "强烈建议拒绝";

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

      {/* 初始态 */}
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

      {/* 扫描动画：三维度逐个点亮 */}
      {loading && (
        <div className="py-4">
          <div className="space-y-2 mb-5">
            {SCAN_DIMS.map((label, i) => {
              const state =
                i < scanStep ? "done" : i === scanStep ? "active" : "pending";
              return (
                <div
                  key={label}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-colors duration-300 ${
                    state === "active"
                      ? "bg-violet-400/[0.06] border-violet-400/[0.25]"
                      : "bg-white/[0.02] border-white/[0.05]"
                  }`}
                >
                  {state === "done" ? (
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-400 shrink-0"
                      strokeWidth={2.2}
                    />
                  ) : state === "active" ? (
                    <Loader2
                      className="w-5 h-5 text-violet-400 animate-spin shrink-0"
                      strokeWidth={2.2}
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full border border-white/[0.15] shrink-0" />
                  )}
                  <span
                    className={`text-sm flex-1 ${
                      state === "pending" ? "text-zinc-600" : "text-zinc-300"
                    }`}
                  >
                    {label}
                  </span>
                  <span
                    className={`text-[11px] shrink-0 ${
                      state === "done"
                        ? "text-emerald-400"
                        : state === "active"
                        ? "text-violet-300"
                        : "text-zinc-700"
                    }`}
                  >
                    {state === "done" ? "已完成" : state === "active" ? "分析中…" : "待分析"}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500 text-center">
            {anchoring ? "审计完成 · 正在将报告哈希锚定上链" : "AI 正在分析提案（链下推理）"}
          </p>
          {anchoring && (
            <p className="text-[11px] text-zinc-600 text-center mt-1.5">
              请在钱包中确认签名
            </p>
          )}
        </div>
      )}

      {/* 错误态 */}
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

      {/* 报告：戏剧性展示 */}
      {report && !loading && (
        <div className="space-y-5">
          {/* 总分（滚动） + 盖章结论 */}
          <div className="flex items-center gap-5">
            <div className="text-center shrink-0">
              <div
                className={`num text-5xl font-semibold ${scoreColor} ${
                  report.score < 40 ? "animate-score-alert rounded-2xl" : ""
                }`}
              >
                {displayScore}
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-600 mt-1">
                综合评分
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span
                className={`inline-flex items-center gap-2 text-sm font-bold px-4 py-1.5 rounded-lg border-2 uppercase tracking-[0.12em] -rotate-3 animate-stamp-in ${
                  stampStyles[report.verdict] || ""
                }`}
              >
                {verdictIcons[report.verdict]}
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

          {/* 关键发现：拒绝结论时红色警示高亮 */}
          {report.highlights && report.highlights.length > 0 && (
            <div
              className={`rounded-xl p-3.5 border ${
                isReject
                  ? "bg-red-400/[0.04] border-red-400/[0.18]"
                  : "bg-white/[0.02] border-white/[0.05]"
              }`}
            >
              <p
                className={`text-[10px] uppercase tracking-[0.15em] mb-2 ${
                  isReject ? "text-red-400/80" : "text-zinc-600"
                }`}
              >
                {isReject ? "可疑点" : "关键发现"}
              </p>
              <ul className="space-y-1.5">
                {report.highlights.map((h, i) => (
                  <li
                    key={i}
                    className={`text-xs flex gap-2.5 items-center animate-fade-up ${
                      isReject ? "text-red-300/90" : "text-zinc-400"
                    }`}
                    style={{ animationDelay: `${0.15 + i * 0.15}s` }}
                  >
                    {isReject ? (
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-red-400 shrink-0"
                        strokeWidth={2.2}
                      />
                    ) : (
                      <span className="w-1 h-1 rounded-full bg-violet-400 shrink-0" />
                    )}
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 上链状态 */}
          <div className="flex items-center gap-2 text-xs pt-3 border-t border-white/[0.06]">
            {anchored ? (
              <>
                <span className="text-emerald-400 inline-flex items-center gap-1.5 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                  报告已锚定上链
                </span>
                <span className="num text-zinc-600 truncate flex-1">
                  {anchored.slice(0, 20)}…
                </span>
              </>
            ) : anchoring ? (
              <span className="text-amber-300 inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.2} />
                正在锚定上链…
              </span>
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
