const LIMITED_VALUES = new Set([null, undefined, "", "API quota limited"]);

function numberFrom(value) {
  if (LIMITED_VALUES.has(value)) {
    return null;
  }

  const number = Number(String(value).replace(/[%,$]/g, ""));
  return Number.isFinite(number) ? number : null;
}

function signal(label, score, explanation) {
  return {
    label,
    score,
    status: score >= 70 ? "Strong" : score >= 45 ? "Mixed" : "Caution",
    explanation
  };
}

export default function buildResearchBrief(financialData, sentiment, decision, news) {
  const peRatio = numberFrom(financialData.peRatio);
  const growth = numberFrom(financialData.revenueGrowth);
  const margin = numberFrom(financialData.profitMargin);
  const sentimentScore = numberFrom(sentiment.score) || 0;
  const availableFields = [
    financialData.currentStockPrice,
    financialData.marketCap,
    financialData.peRatio,
    financialData.revenue,
    financialData.profitMargin,
    financialData.revenueGrowth
  ].filter((value) => !LIMITED_VALUES.has(value)).length;
  const coverage = Math.round((availableFields / 6) * 100);

  const valuationScore = peRatio === null ? 45 : peRatio <= 0 ? 25 : peRatio <= 25 ? 80 : peRatio <= 40 ? 62 : 35;
  const growthScore = growth === null ? 45 : growth >= 15 ? 85 : growth >= 5 ? 68 : growth >= 0 ? 52 : 25;
  const profitabilityScore = margin === null ? 45 : margin >= 20 ? 85 : margin >= 10 ? 68 : margin >= 0 ? 48 : 20;
  const newsScore = Math.max(0, Math.min(100, 50 + sentimentScore / 2));

  const bullCase = [];
  const bearCase = [];

  if (peRatio !== null && peRatio <= 35) bullCase.push(`PE ratio of ${financialData.peRatio} is within the model's reasonable range.`);
  if (peRatio !== null && peRatio > 35) bearCase.push(`PE ratio of ${financialData.peRatio} raises valuation sensitivity.`);
  if (growth !== null && growth > 0) bullCase.push(`Reported revenue growth is positive at ${financialData.revenueGrowth}.`);
  if (growth !== null && growth < 0) bearCase.push(`Revenue growth is negative at ${financialData.revenueGrowth}.`);
  if (margin !== null && margin >= 10) bullCase.push(`Profit margin of ${financialData.profitMargin} supports financial resilience.`);
  if (margin !== null && margin < 10) bearCase.push(`Profit margin of ${financialData.profitMargin} leaves less operating cushion.`);
  if (sentimentScore > 10) bullCase.push(`Recent coverage has a positive sentiment score of ${sentiment.score}.`);
  if (sentimentScore < -10) bearCase.push(`Recent coverage has a negative sentiment score of ${sentiment.score}.`);

  if (!bullCase.length) bullCase.push("The company has a verified public-market price and valuation profile for further diligence.");
  if (!bearCase.length) bearCase.push("Several fundamentals are unavailable, so the recommendation carries evidence risk.");
  if (coverage < 70) bearCase.push(`Financial field coverage is ${coverage}%, limiting conviction in the recommendation.`);

  return {
    scorecard: [
      signal("Valuation", valuationScore, peRatio === null ? "PE data unavailable" : `Based on PE ratio ${financialData.peRatio}`),
      signal("Growth", growthScore, growth === null ? "Growth data unavailable" : `Revenue growth ${financialData.revenueGrowth}`),
      signal("Profitability", profitabilityScore, margin === null ? "Margin data unavailable" : `Profit margin ${financialData.profitMargin}`),
      signal("News", newsScore, `${sentiment.classification} across ${news.length} recent article${news.length === 1 ? "" : "s"}`)
    ],
    bullCase: bullCase.slice(0, 3),
    bearCase: bearCase.slice(0, 3),
    coverage: {
      percentage: coverage,
      available: availableFields,
      total: 6,
      label: coverage >= 80 ? "High coverage" : coverage >= 50 ? "Partial coverage" : "Limited coverage"
    },
    baseConfidence: numberFrom(decision.confidence) || 50
  };
}
