import { NextResponse } from "next/server";
import analyzeSentiment from "@/lib/analyzeSentiment";
import fetchFinancialData from "@/lib/fetchFinancialData";
import fetchNews from "@/lib/fetchNews";
import investmentAgent from "@/lib/investmentAgent";
import buildResearchBrief from "@/lib/buildResearchBrief";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validateCompany(company) {
  if (typeof company !== "string") {
    return "Company must be a string.";
  }

  const trimmedCompany = company.trim();

  if (trimmedCompany.length < 2) {
    return "Enter a valid company name.";
  }

  if (trimmedCompany.length > 80) {
    return "Company name is too long.";
  }

  return "";
}

function userSafeErrorMessage(error) {
  const message = error instanceof Error ? error.message : "Unexpected analysis failure.";

  if (message.includes("Alpha Vantage") || message.includes("free API requests")) {
    return "Alpha Vantage rate limit reached. Wait a minute, then try again, or use a fresh Alpha Vantage API key.";
  }

  if (message.includes("NewsAPI")) {
    return "NewsAPI could not return recent articles for this company. Check the News API key or try another company.";
  }

  if (message.includes("GEMINI_API_KEY") || message.includes("NEWS_API_KEY") || message.includes("ALPHA_VANTAGE_KEY")) {
    return message;
  }

  if (message.includes("429 Too Many Requests") || message.includes("quota")) {
    return "An upstream API quota was reached. The app will keep using fallback analysis where possible, but market/news APIs may still need a short wait.";
  }

  return message.slice(0, 280);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const company = body?.company;
    const validationError = validateCompany(company);

    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const normalizedCompany = company.trim();
    const financialData = await fetchFinancialData(normalizedCompany);
    let news = [];

    try {
      news = await fetchNews(financialData.companyName || normalizedCompany);
    } catch (newsError) {
      console.warn("News lookup failed, continuing with neutral sentiment:", newsError);
    }

    const sentiment = await analyzeSentiment(news);
    const decision = await investmentAgent(financialData, sentiment);
    const researchBrief = buildResearchBrief(financialData, sentiment, decision, news);

    return NextResponse.json({
      company: normalizedCompany,
      financialData,
      news,
      sentiment,
      decision,
      researchBrief,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("Analyze API error:", error);

    const message = userSafeErrorMessage(error);
    const isConfigurationError = message.includes("is missing");

    return NextResponse.json(
      {
        error: message
      },
      {
        status: isConfigurationError ? 500 : 502
      }
    );
  }
}
