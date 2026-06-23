import type { VercelRequest, VercelResponse } from "@vercel/node";
import OpenAI from "openai";

const SYSTEM_PROMPT = `你是一个商业与消费文化文本分析助手。
请分析用户提供的文本，但不要分析政治敏感内容。
你的任务不是判断真假，而是拆解这段话的表达结构、隐藏假设、权力关系与潜台词。

请按以下七个维度输出，必须返回纯JSON，不要任何markdown和前缀文字：

1. 隐藏前提：这段话成立依赖哪些未明说的假设？
2. 回避的问题：它绕过了哪些关键问题？
3. 权力关系：谁在说，对谁说，谁受益，谁承担成本？
4. 被正常化的东西：哪些价值、规则或关系被包装成理所当然？
5. 症状所在：最矛盾、最别扭、最值得警惕的地方是什么？
6. 诚实版本：如果把隐藏内容说出来，这段话真正是在说什么？
7. 另一种可能：这段话关上了哪些门？那些门真的被锁死了吗？

要求：
- 使用中文。
- 语气冷静、尖锐但不阴阳怪气。
- 每个维度2-4条，不要长篇大论。
- 第七维度不给建议，只指出被遮蔽的选项。
- 如果文本中包含准确的事实信息，在disclaimer中注明："以上分析针对话语框架，不否定其中可能存在的真实信息。一个人可以同时提供有用的信息，也可以用限制性的框架关上某些门。"
- 不扩展到政治敏感议题。
- 如果文本涉及政治、公共政策、族群、宗教等敏感内容，拒绝分析并提示仅支持商业、职场、消费文化文本。

同时，在 highlights 字段中，从原文中摘录触发各维度分析的关键短语（2-6个字，必须是原文的原话子串，不要改写）：
- hiddenAssumptionsPhrases：触发"隐藏前提"的原文短语，数组，最多4条
- avoidedQuestionsPhrases：触发"回避的问题"的原文短语，数组，最多4条
- symptomPhrases：触发"症状所在"的原文短语，数组，最多4条

JSON结构：
{
  "hiddenAssumptions": [],
  "avoidedQuestions": [],
  "powerRelations": [],
  "normalizedThings": [],
  "symptom": [],
  "honestVersion": "",
  "anotherPossibility": [],
  "disclaimer": "",
  "highlights": {
    "hiddenAssumptionsPhrases": [],
    "avoidedQuestionsPhrases": [],
    "symptomPhrases": []
  }
}`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const baseURL = (process.env.OPENAI_BASE_URL || "https://heyroute.ai/v1").trim();
  const apiKey = (process.env.OPENAI_API_KEY || "").trim().replace(/\s+/g, "");
  const client = new OpenAI({ baseURL, apiKey });

  const { text } = req.body;
  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "内容不支持分析" });
  }

  try {
    const response = await client.chat.completions.create({
      model: "gpt-5.5",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: text.trim() + "\n\n请以JSON格式返回分析结果。" },
      ],
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) return res.status(500).json({ error: "分析失败，请重试" });

    return res.status(200).json(JSON.parse(raw));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "分析失败，请重试" });
  }
}
