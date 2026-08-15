import { NextRequest, NextResponse } from "next/server";
import { keccak256, toHex } from "viem";

// AI 审计官 —— 链下 AI 推理，结果哈希由前端锚定上链
// 兼容任意 OpenAI 格式的 LLM 服务（DeepSeek / OpenAI / SiliconFlow / Moonshot ...）
// 环境变量：
//   AI_API_KEY  必填，LLM API Key（服务端使用，绝不暴露给前端）
//   AI_BASE_URL 可选，默认 https://api.deepseek.com
//   AI_MODEL    可选，默认 deepseek-chat

const AI_BASE_URL = process.env.AI_BASE_URL || "https://api.deepseek.com";
const AI_MODEL = process.env.AI_MODEL || "deepseek-chat";

const SYSTEM_PROMPT = `你是 Bloom Protocol（链上公益 DAO）的 AI 公益审计官。
你的职责：对公益提案做严格审计，帮助投票者识别风险、判断预算与里程碑是否合理，防止骗捐与资金滥用。
你必须只输出一个 JSON 对象，不要输出任何其他文字或 Markdown。
JSON 结构如下：
{
  "score": 0-100 的整数综合评分,
  "verdict": "建议支持" | "谨慎观察" | "强烈建议拒绝" 三选一,
  "budget": { "level": "合理" | "偏高" | "偏低" | "无法判断", "comment": "一句话说明依据" },
  "verifiability": { "level": "可验证" | "部分可验证" | "无法验证", "comment": "一句话说明依据" },
  "risk": { "level": "低风险" | "中风险" | "高风险", "comment": "一句话说明依据" },
  "summary": "80 字以内的总评",
  "highlights": ["最多 3 条关键发现，每条 20 字以内"]
}
评判要点：
1. 预算与市场行情是否匹配（公益项目常见报价范围要懂）
2. 里程碑是否具体、可验证（可拍照/可查证），拒绝空话（如"提升幸福指数"）
3. 骗捐特征识别：描述煽情但无具体执行计划、受益方不明确、金额与用途不匹配、里程碑无法验收
4. 语言为中文`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, amount, milestones } = body || {};

    if (!title || !description) {
      return NextResponse.json({ error: "缺少提案标题或描述" }, { status: 400 });
    }

    const apiKey = process.env.AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "服务端未配置 AI_API_KEY，请在环境变量中设置" },
        { status: 500 }
      );
    }

    const userPrompt = JSON.stringify({
      提案标题: title,
      提案描述: description,
      申请金额: `${amount ?? "未填写"} MON（Monad 原生代币）`,
      里程碑计划: milestones ?? [],
    });

    const llmRes = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: 800,
        response_format: { type: "json_object" },
      }),
    });

    if (!llmRes.ok) {
      const errText = await llmRes.text();
      console.error("[AI审计] LLM 调用失败:", llmRes.status, errText.slice(0, 300));
      return NextResponse.json(
        { error: `AI 服务调用失败 (${llmRes.status})` },
        { status: 502 }
      );
    }

    const llmData = await llmRes.json();
    const content = llmData?.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ error: "AI 返回内容为空" }, { status: 502 });
    }

    // 解析结构化报告（容忍 LLM 偶尔包裹代码块）
    const cleaned = content.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    const report = JSON.parse(cleaned);

    // 计算报告哈希 —— 前端调用 setAIReportHash 锚定上链
    const reportHash = keccak256(toHex(JSON.stringify(report)));

    return NextResponse.json({ report, reportHash });
  } catch (error) {
    console.error("[AI审计] 异常:", error);
    return NextResponse.json({ error: "AI 审计服务异常" }, { status: 500 });
  }
}
