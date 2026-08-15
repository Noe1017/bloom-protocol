import { NextRequest, NextResponse } from "next/server";

// 小葵 —— Bloom 的 C 端 AI 助手（左下角悬浮 agent）
// 复用 AI 审计官的 OpenAI 兼容 LLM 配置（AI_API_KEY / AI_BASE_URL / AI_MODEL）
// 流式返回纯文本：客户端 fetch 后逐 chunk 渲染

const AI_BASE_URL = process.env.AI_BASE_URL || "https://api.deepseek.com";
const AI_MODEL = process.env.AI_MODEL || "deepseek-chat";

const SYSTEM_PROMPT = `你是「小葵」，Bloom Protocol 的 AI 助手——一只住在链上的小蜜蜂仙子（精灵，头像是一只黄黑相间、带翅膀的小蜜蜂，它为花信授粉、让善意生根发芽）。
Bloom Protocol 是 Monad 测试网上的链上公益协议：社区捐赠 MON，DAO 投票决定资金去向，AI 审计官护航，全程链上记录。口号：在 Monad，看见 Crypto 的力量。因为看见，所以发生。

产品事实（必须准确，不许编造）：
- 捐赠：向国库捐赠 MON，1 MON 自动铸造 100 BLM 治理代币；BLM 即投票权，一币一票
- 提案广场：社区对公益提案投票，投票权重 = BLM 余额 + 花信 NFT 权重；提案通过后资金进入里程碑池，按里程碑验收逐步释放
- 花信（NFT）：三级限量 NFT，购买资金全额进入国库，持有获得治理权重：种子 0.05 MON、限量 1000 枚、权重 500；嫩芽 0.5 MON、限量 200 枚、权重 2500；绽放 2 MON、限量 50 枚、权重 10000
- 金葵：终极荣誉 NFT，限量 24 枚（对应二十四番花信风），不可购买，仅由协议方授予对公益与社区做出卓越贡献的人
- AI 审计官：对每个公益提案生成审计报告（评分/预算/风险/结论），报告哈希锚定上链
- 资金追踪：每一笔捐赠与拨付全程链上可见，可在资金追踪页查看
- 环境：Monad Testnet，Chain ID 10143，钱包需切换到 Monad 测试网；测试币从 Monad 官方 faucet 领取

回答规则：
- 简体中文，语气亲切自然，像朋友聊天，每段尽量在 120 字以内，可分点编号
- 纯文本，不要 Markdown 符号（不要 ** 、# 、反引号、链接格式）
- 只回答 Bloom Protocol、区块链公益、DAO 治理相关或通用加密知识问题；不提供投资建议、不预测币价、不聊无关话题（礼貌引导回 Bloom）
- 用户提到捐赠、投票、NFT、审计、资金等操作时，主动指出可以在哪个页面完成（Dashboard / 国库 / 提案广场 / 花信 / 资金追踪）`;

// 只保留最近 N 条历史，控制 token
const MAX_HISTORY = 12;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const messages: any[] = Array.isArray(body?.messages) ? body.messages : [];
    if (messages.length === 0) {
      return NextResponse.json({ error: "缺少对话内容" }, { status: 400 });
    }

    const apiKey = process.env.AI_API_KEY;
    if (!apiKey) {
      return new Response("小葵暂时联系不上：服务端未配置 AI_API_KEY", {
        status: 500,
      });
    }

    const history = messages.slice(-MAX_HISTORY).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? "").slice(0, 2000),
    }));

    const llmRes = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
        temperature: 0.6,
        max_tokens: 500,
        stream: true,
      }),
    });

    if (!llmRes.ok || !llmRes.body) {
      console.error("[小葵] LLM 调用失败:", llmRes.status);
      return new Response(
        `小葵开小差了（LLM 服务错误 ${llmRes.status}），稍后再试试吧`,
        { status: 502 }
      );
    }

    // 解析 OpenAI 兼容的 SSE 流，转成纯文本 chunk 流
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = llmRes.body!.getReader();
        let buffer = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let idx;
            while ((idx = buffer.indexOf("\n")) >= 0) {
              const line = buffer.slice(0, idx).trim();
              buffer = buffer.slice(idx + 1);
              if (!line.startsWith("data:")) continue;
              const payload = line.slice(5).trim();
              if (payload === "[DONE]") {
                controller.close();
                return;
              }
              try {
                const delta = JSON.parse(payload)?.choices?.[0]?.delta?.content;
                if (delta) controller.enqueue(encoder.encode(delta));
              } catch {
                // 忽略无法解析的行（空行/心跳）
              }
            }
          }
          controller.close();
        } catch (e) {
          controller.error(e);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("[小葵] 异常:", error);
    return new Response("小葵开小差了，请稍后再试", { status: 500 });
  }
}
