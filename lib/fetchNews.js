import { getCachedValue, setCachedValue } from "./cache";
import { fetchWithRetry, requireEnv } from "./http";

function cleanText(value) {
  return value ? value.replace(/\s+/g, " ").trim() : "";
}

export default async function fetchNews(company) {
  const normalizedCompany = company.trim().toLowerCase();
  const cacheKey = `news:${normalizedCompany}`;
  const cached = getCachedValue(cacheKey);

  if (cached) {
    return cached;
  }

  const apiKey = requireEnv("NEWS_API_KEY");
  const url = new URL("https://newsapi.org/v2/everything");

  url.searchParams.set("q", `"${company}" AND (stock OR earnings OR revenue OR market OR business)`);
  url.searchParams.set("language", "en");
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("pageSize", "5");
  url.searchParams.set("apiKey", apiKey);

  const response = await fetchWithRetry(url.toString());
  const data = await response.json();

  if (data.status !== "ok") {
    throw new Error(data.message || "NewsAPI request failed.");
  }

  const articles = (data.articles || []).slice(0, 5).map((article) => ({
    headline: cleanText(article.title),
    summary: cleanText(article.description || article.content || "No summary available."),
    publicationDate: article.publishedAt ? new Date(article.publishedAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    }) : "Unknown date",
    source: article.source?.name || "Unknown source",
    url: article.url || null
  }));

  setCachedValue(cacheKey, articles, 10 * 60 * 1000);
  return articles;
}
