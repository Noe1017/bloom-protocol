"use client";

// 小葵 —— 左下角 AI 助手浮窗
// 流式对话：POST /api/agent，逐 chunk 渲染；对话历史存 localStorage
// 设计参考 Neverland 的 Nadette：悬浮头像入口 + 玻璃面板 + 建议问题 + 流式回复

import { useEffect, useRef, useState } from "react";
import { Minus, RotateCcw, SendHorizontal } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

const STORAGE_KEY = "bloom-xiaokui-thread";

const QUICK_QUESTIONS = [
  "怎么捐赠?",
  "投票权重怎么算?",
  "什么是花信?",
  "AI 审计官怎么工作?",
];

function loadHistory(): Msg[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((m) => m?.content?.trim?.() !== "")
      : [];
  } catch {
    return [];
  }
}

export function AgentWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(
    () => (typeof window === "undefined" ? [] : loadHistory())
  );
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // 对话自动滚到底部
  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  // 历史持久化（流式结束才落盘，避免存到半截回复）
  useEffect(() => {
    if (streaming) return;
    try {
      const clean = messages.filter((m) => m.content.trim() !== "");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean.slice(-20)));
    } catch {
      // localStorage 不可用时忽略
    }
  }, [messages, streaming]);

  const reset = () => {
    setMessages([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // 忽略
    }
  };

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || streaming) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setStreaming(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "");
        throw new Error(errText || `请求失败 (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
    } catch (e) {
      const msg = (e as Error).message || "网络异常,请稍后再试";
      setMessages([...next, { role: "assistant", content: msg }]);
    } finally {
      setStreaming(false);
    }
  };

  return (
    <>
      {/* ===== 悬浮入口 ===== */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="打开小葵助手"
          className="fixed z-50 bottom-20 left-4 sm:bottom-6 sm:left-6 h-12 w-12 rounded-full border border-white/[0.14] bg-[#0a0f0d]/90 backdrop-blur-xl shadow-[0_0_24px_-6px_rgba(52,211,153,0.55)] hover:scale-105 transition-transform animate-fade-up"
        >
          <img
            src="/logo/candidates/noto-fairy.svg"
            alt="小葵"
            className="w-full h-full rounded-full select-none"
          />
          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#050607] animate-pulse" />
        </button>
      )}

      {/* ===== 对话面板 ===== */}
      {open && (
        <div className="fixed z-50 bottom-20 left-3 right-3 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[380px] h-[min(540px,calc(100vh-11rem))] sm:h-[540px] flex flex-col rounded-2xl border border-white/[0.1] bg-[#0a0f0d]/95 backdrop-blur-2xl shadow-2xl animate-fade-up overflow-hidden">
          {/* 头部 */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] shrink-0">
            <div className="relative">
              <img
                src="/logo/candidates/noto-fairy.svg"
                alt="小葵"
                className="w-9 h-9 rounded-full select-none"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0a0f0d]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">小葵</div>
              <div className="text-[11px] text-zinc-500">你的链上公益助手</div>
            </div>
            <button
              onClick={reset}
              title="新对话"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={2} />
            </button>
            <button
              onClick={() => setOpen(false)}
              title="最小化"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
            >
              <Minus className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          {/* 消息区 */}
          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.length === 0 && (
              <>
                <div className="self-start bg-white/[0.04] border border-white/[0.08] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm text-zinc-300 whitespace-pre-wrap max-w-[85%]">
                  你好，我是小葵，住在链上的小蜜蜂仙子。
                  {"\n"}
                  关于捐赠、投票、花信、审计、资金……尽管问我。
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="text-xs border border-emerald-400/[0.22] bg-emerald-400/[0.06] text-emerald-300 rounded-full px-3 py-1.5 hover:bg-emerald-400/[0.12] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </>
            )}
            {messages.map((m, i) => {
              const isUser = m.role === "user";
              const isTyping = !isUser && streaming && i === messages.length - 1 && m.content === "";
              return (
                <div
                  key={i}
                  className={`px-3.5 py-2.5 text-sm whitespace-pre-wrap max-w-[85%] ${
                    isUser
                      ? "self-end bg-emerald-400/[0.12] border border-emerald-400/[0.18] text-emerald-50 rounded-2xl rounded-br-sm"
                      : "self-start bg-white/[0.04] border border-white/[0.08] text-zinc-200 rounded-2xl rounded-bl-sm"
                  }`}
                >
                  {isTyping ? (
                    <span className="flex items-center gap-1 h-5">
                      {[0, 1, 2].map((d) => (
                        <span
                          key={d}
                          className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce"
                          style={{ animationDelay: `${d * 0.15}s` }}
                        />
                      ))}
                    </span>
                  ) : (
                    m.content
                  )}
                </div>
              );
            })}
          </div>

          {/* 输入区 */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="border-t border-white/[0.06] p-3 flex items-end gap-2 shrink-0"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="问小葵任何关于 Bloom 的问题…"
              rows={1}
              className="flex-1 resize-none bg-white/[0.04] border border-white/[0.09] rounded-xl px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:outline-none focus:border-emerald-400/[0.4] max-h-24"
            />
            <button
              type="submit"
              disabled={!input.trim() || streaming}
              className="w-9 h-9 rounded-xl bg-emerald-400/90 text-[#050607] flex items-center justify-center shrink-0 disabled:opacity-40 hover:bg-emerald-300 transition-colors"
            >
              <SendHorizontal className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
