function parsePercent(value) {
  if (!value || typeof value !== "string") {
    return null;
  }

  const parsed = Number(value.replace("%", ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function parseNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isRecoverableModelError(error) {
  const message = error instanceof Error ? error.message : String(error);

  return (
    message.includes("429 Too Many Requests") ||
    message.includes("quota") ||
    message.includes("not found for API version") ||
    message.includes("is not found")
  );
}

export function fallbackSentiment(newsArticles) {
  if (!newsArticles.length) {
    return {
      classification: "Neutral",
      score: "0",
      summary: "No recent news articles were returned, so sentiment is treated as neutral."
    };
  }

  const positiveWords = [
    "growth",
    "profit",
    "beats",
    "surge",
    "strong",
    "record",
    "upgrade",
    "expands",
    "gain",
    "higher",
    "optimistic"
  ];
  const negativeWords = [
    "loss",
    "decline",
    "miss",
    "lawsuit",
    "risk",
    "cuts",
    "falls",
    "lower",
    "weak",
    "probe",
    "warning"
  ];

  const text = newsArticles
    .map((article) => `${article.headline} ${article.summary}`)
    .join(" ")
    .toLowerCase();

  const positiveScore = positiveWords.reduce((score, word) => score + (text.includes(word) ? 1 : 0), 0);
  const negativeScore = negativeWords.reduce((score, word) => score + (text.includes(word) ? 1 : 0), 0);
  const rawScore = Math.max(-100, Math.min(100, (positiveScore - negativeScore) * 15));

  let classification = "Neutral";
  if (rawScore >= 20) {
    classification = "Positive";
  } else if (rawScore <= -20) {
    classification = "Negative";
  }

  return {
    classification,
    score: String(rawScore),
    summary: "Gemini quota was unavailable, so sentiment was estimated from recent news language."
  };
}

export function fallbackInvestmentDecision(financialData, newsSentiment) {
  const revenueGrowth = parsePercent(financialData.revenueGrowth);
  const profitMargin = parsePercent(financialData.profitMargin);
  const peRatio = parseNumber(financialData.peRatio);
  const sentimentScore = parseNumber(newsSentiment.score) || 0;

  let score = 50;
  const reasoning = [];

  if (revenueGrowth !== null && revenueGrowth > 10) {
    score += 15;
    reasoning.push("Revenue growth is positive and supports business momentum.");
  } else if (revenueGrowth !== null && revenueGrowth < 0) {
    score -= 15;
    reasoning.push("Revenue growth is negative, which weakens the investment case.");
  }

  if (profitMargin !== null && profitMargin > 10) {
    score += 15;
    reasoning.push("Profit margins indicate healthy operating performance.");
  } else if (profitMargin !== null && profitMargin < 3) {
    score -= 12;
    reasoning.push("Profit margins appear thin, increasing execution risk.");
  }

  if (peRatio !== null && peRatio > 0 && peRatio <= 35) {
    score += 8;
    reasoning.push("Valuation appears within a reasonable range based on PE ratio.");
  } else if (peRatio !== null && peRatio > 60) {
    score -= 10;
    reasoning.push("The PE ratio is elevated, so valuation risk is higher.");
  }

  if (sentimentScore > 20) {
    score += 10;
    reasoning.push("Recent news sentiment is positive.");
  } else if (sentimentScore < -20) {
    score -= 10;
    reasoning.push("Recent news sentiment is negative.");
  } else {
    reasoning.push("Recent news sentiment is mixed or neutral.");
  }

  const boundedScore = Math.max(15, Math.min(92, score));
  const risk = boundedScore >= 75 ? "Low" : boundedScore >= 55 ? "Medium" : "High";

  return {
    decision: boundedScore >= 60 ? "INVEST" : "PASS",
    confidence: `${boundedScore}%`,
    reasoning: reasoning.slice(0, 4),
    risk
  };
}
