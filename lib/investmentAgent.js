import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { getCachedValue, setCachedValue } from "./cache";
import { fallbackInvestmentDecision, isRecoverableModelError } from "./fallbackAnalysis";
import { requireEnv } from "./http";
import { extractJsonObject } from "./json";

function normalizeDecision(rawDecision) {
  const decision = rawDecision?.decision === "INVEST" ? "INVEST" : "PASS";
  const reasoning = Array.isArray(rawDecision?.reasoning)
    ? rawDecision.reasoning.filter(Boolean).slice(0, 6)
    : ["The agent could not produce detailed reasoning."];

  return {
    decision,
    confidence: rawDecision?.confidence || "60%",
    reasoning,
    risk: rawDecision?.risk || "Medium"
  };
}

export default async function investmentAgent(financialData, newsSentiment) {
  const cacheKey = `decision:${financialData.symbol}:${JSON.stringify(newsSentiment)}`;
  const cached = getCachedValue(cacheKey);

  if (cached) {
    return cached;
  }

  if (process.env.USE_GEMINI === "false") {
    const decision = fallbackInvestmentDecision(financialData, newsSentiment);
    setCachedValue(cacheKey, decision, 20 * 60 * 1000);
    return decision;
  }

  const model = new ChatGoogleGenerativeAI({
    apiKey: requireEnv("GEMINI_API_KEY"),
    model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
    temperature: 0.2
  });

  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      `You are a professional Wall Street investment analyst.
Analyze the company based on:
1. Financial Health
2. Market Position
3. Revenue Growth
4. Profitability
5. News Sentiment
6. Risk Level

Return only valid JSON. Do not include markdown.`
    ],
    [
      "human",
      `Financial Data:
{financialData}

News Sentiment:
{newsSentiment}

Return this exact schema:
{{
  "decision": "INVEST or PASS",
  "confidence": "percentage string",
  "reasoning": ["reason 1", "reason 2", "reason 3"],
  "risk": "Low | Medium | High"
}}`
    ]
  ]);

  const chain = prompt.pipe(model);
  let decision;

  try {
    const response = await chain.invoke({
      financialData: JSON.stringify(financialData, null, 2),
      newsSentiment: JSON.stringify(newsSentiment, null, 2)
    });

    decision = normalizeDecision(extractJsonObject(response.content));
  } catch (error) {
    if (!isRecoverableModelError(error)) {
      throw error;
    }

    decision = fallbackInvestmentDecision(financialData, newsSentiment);
  }

  setCachedValue(cacheKey, decision, 20 * 60 * 1000);
  return decision;
}
