import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { getCachedValue, setCachedValue } from "./cache";
import { fallbackSentiment, isRecoverableModelError } from "./fallbackAnalysis";
import { requireEnv } from "./http";
import { extractJsonObject } from "./json";

export default async function analyzeSentiment(newsArticles) {
  const cacheKey = `sentiment:${JSON.stringify(newsArticles.map((article) => article.headline))}`;
  const cached = getCachedValue(cacheKey);

  if (cached) {
    return cached;
  }

  if (process.env.USE_GEMINI === "false") {
    const sentiment = fallbackSentiment(newsArticles);
    setCachedValue(cacheKey, sentiment, 20 * 60 * 1000);
    return sentiment;
  }

  const model = new ChatGoogleGenerativeAI({
    apiKey: requireEnv("GEMINI_API_KEY"),
    model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
    temperature: 0.1
  });

  const prompt = `Analyze the sentiment of these latest company news articles.

Return only valid JSON with this schema:
{
  "classification": "Positive | Negative | Neutral",
  "score": "number from -100 to 100",
  "summary": "short explanation"
}

Articles:
${newsArticles.map((article, index) => `${index + 1}. ${article.headline} - ${article.summary}`).join("\n")}`;

  let parsed;

  try {
    const response = await model.invoke(prompt);
    parsed = extractJsonObject(response.content);
  } catch (error) {
    if (!isRecoverableModelError(error)) {
      throw error;
    }

    const sentiment = fallbackSentiment(newsArticles);
    setCachedValue(cacheKey, sentiment, 20 * 60 * 1000);
    return sentiment;
  }

  const sentiment = {
    classification: ["Positive", "Negative", "Neutral"].includes(parsed.classification)
      ? parsed.classification
      : "Neutral",
    score: String(parsed.score ?? "0"),
    summary: parsed.summary || "Sentiment analysis completed."
  };

  setCachedValue(cacheKey, sentiment, 20 * 60 * 1000);
  return sentiment;
}
