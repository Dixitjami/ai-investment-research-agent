import { getCachedValue, setCachedValue } from "./cache";
import { fetchWithRetry, requireEnv } from "./http";

function compactNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2
  }).format(number);
}

function percentValue(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return `${(number * 100).toFixed(2)}%`;
}

function priceValue(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return `$${number.toFixed(2)}`;
}

function currencyPriceValue(value, currency = "USD") {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    maximumFractionDigits: 2
  }).format(number);
}

const COMMON_COMPANY_SYMBOLS = {
  apple: { symbol: "AAPL", companyName: "Apple Inc.", sector: "Technology", industry: "Consumer Electronics" },
  microsoft: { symbol: "MSFT", companyName: "Microsoft Corporation", sector: "Technology", industry: "Software - Infrastructure" },
  tesla: { symbol: "TSLA", companyName: "Tesla Inc.", sector: "Consumer Cyclical", industry: "Auto Manufacturers" },
  infosys: { symbol: "INFY", companyName: "Infosys Limited", sector: "Technology", industry: "Information Technology Services" },
  tcs: { symbol: "TCS.NS", companyName: "Tata Consultancy Services Limited", sector: "Technology", industry: "Information Technology Services" },
  "tata consultancy services": { symbol: "TCS.NS", companyName: "Tata Consultancy Services Limited", sector: "Technology", industry: "Information Technology Services" }
};

const QUOTA_LIMITED = "API quota limited";

function fallbackFinancialProfile(company) {
  const knownCompany = COMMON_COMPANY_SYMBOLS[company.trim().toLowerCase()];

  return {
    symbol: knownCompany?.symbol || company.trim().toUpperCase(),
    companyName: knownCompany?.companyName || company.trim(),
    currentStockPrice: null,
    marketCap: null,
    peRatio: null,
    revenue: QUOTA_LIMITED,
    profitMargin: QUOTA_LIMITED,
    revenueGrowth: QUOTA_LIMITED,
    sector: knownCompany?.sector || QUOTA_LIMITED,
    industry: knownCompany?.industry || QUOTA_LIMITED,
    description: "Financial data provider limits are currently unavailable, so this report is running in limited mode."
  };
}

async function alphaVantageRequest(params) {
  const apiKey = requireEnv("ALPHA_VANTAGE_KEY");
  const url = new URL("https://www.alphavantage.co/query");

  Object.entries({ ...params, apikey: apiKey }).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetchWithRetry(url.toString());
  const data = await response.json();

  if (data.Note || data.Information) {
    throw new Error(data.Note || data.Information);
  }

  if (data["Error Message"]) {
    throw new Error(data["Error Message"]);
  }

  return data;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function yahooValue(field) {
  if (!field) {
    return null;
  }

  return field.raw ?? field.fmt ?? null;
}

async function fetchYahooJson(url) {
  const response = await fetchWithRetry(url, {
    headers: {
      "User-Agent": "Mozilla/5.0"
    }
  }, 1);

  return response.json();
}

async function fetchYahooText(url) {
  const response = await fetchWithRetry(url, {
    headers: {
      "User-Agent": "Mozilla/5.0"
    }
  }, 1);

  return response.text();
}

async function resolveYahooSymbol(company) {
  const knownCompany = COMMON_COMPANY_SYMBOLS[company.trim().toLowerCase()];

  if (knownCompany) {
    return knownCompany;
  }

  const url = new URL("https://query1.finance.yahoo.com/v1/finance/search");
  url.searchParams.set("q", company);
  url.searchParams.set("quotesCount", "5");
  url.searchParams.set("newsCount", "0");

  const data = await fetchYahooJson(url.toString());
  const quotes = data.quotes || [];
  const bestQuote = quotes.find((quote) => quote.quoteType === "EQUITY") || quotes[0];

  if (!bestQuote?.symbol) {
    throw new Error(`No Yahoo Finance symbol found for "${company}".`);
  }

  return {
    symbol: bestQuote.symbol,
    companyName: bestQuote.longname || bestQuote.shortname || bestQuote.symbol,
    sector: bestQuote.sectorDisp || bestQuote.sector || null,
    industry: bestQuote.industryDisp || bestQuote.industry || null
  };
}

async function resolveSymbol(company) {
  const knownCompany = COMMON_COMPANY_SYMBOLS[company.trim().toLowerCase()];

  if (knownCompany) {
    return knownCompany;
  }

  const data = await alphaVantageRequest({
    function: "SYMBOL_SEARCH",
    keywords: company
  });

  const matches = data.bestMatches || [];
  const bestMatch = matches.find((match) => match["4. region"] === "United States") || matches[0];

  if (!bestMatch) {
    throw new Error(`No stock symbol found for "${company}". Try the publicly traded company name or ticker.`);
  }

  return {
    symbol: bestMatch["1. symbol"],
    companyName: bestMatch["2. name"]
  };
}

async function fetchYahooQuote(symbol) {
  const url = new URL("https://query1.finance.yahoo.com/v7/finance/quote");
  url.searchParams.set("symbols", symbol);

  const data = await fetchYahooJson(url.toString());
  const quote = data.quoteResponse?.result?.[0];

  if (!quote) {
    throw new Error(`Yahoo Finance quote was not available for ${symbol}.`);
  }

  return quote;
}

async function fetchYahooChart(symbol) {
  const url = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`);
  url.searchParams.set("range", "1d");
  url.searchParams.set("interval", "1d");

  const data = await fetchYahooJson(url.toString());
  const result = data.chart?.result?.[0];

  if (!result?.meta) {
    throw new Error(`Yahoo Finance chart was not available for ${symbol}.`);
  }

  return result.meta;
}

async function fetchYahooQuotePageStats(symbol) {
  const html = await fetchYahooText(`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`);

  function extractDataField(fieldName) {
    const pattern = new RegExp(`data-field="${fieldName}"[^>]*data-value="([^"]+)"|data-value="([^"]+)"[^>]*data-field="${fieldName}"`, "i");
    const match = html.match(pattern);
    return match ? match[1] || match[2] : null;
  }

  return {
    marketCap: extractDataField("marketCap"),
    peRatio: extractDataField("trailingPE")
  };
}

async function fetchYahooFinancialData(company) {
  const { symbol, companyName: searchedName, sector, industry } = await resolveYahooSymbol(company);
  const [chartMeta, quotePageStats] = await Promise.all([
    fetchYahooChart(symbol),
    fetchYahooQuotePageStats(symbol).catch(() => ({ marketCap: null, peRatio: null }))
  ]);

  return {
    symbol,
    companyName: chartMeta.longName || chartMeta.shortName || searchedName,
    currentStockPrice: currencyPriceValue(chartMeta.regularMarketPrice, chartMeta.currency),
    marketCap: quotePageStats.marketCap || null,
    peRatio: quotePageStats.peRatio || null,
    revenue: QUOTA_LIMITED,
    profitMargin: QUOTA_LIMITED,
    revenueGrowth: QUOTA_LIMITED,
    sector: sector || QUOTA_LIMITED,
    industry: industry || chartMeta.instrumentType || QUOTA_LIMITED,
    description: null
  };
}

export default async function fetchFinancialData(company) {
  const normalizedCompany = company.trim().toLowerCase();
  const cacheKey = `financial:${normalizedCompany}`;
  const cached = getCachedValue(cacheKey);

  if (cached) {
    return cached;
  }

  try {
    const yahooFinancialData = await fetchYahooFinancialData(company);
    setCachedValue(cacheKey, yahooFinancialData, 15 * 60 * 1000);
    return yahooFinancialData;
  } catch (error) {
    console.warn("Yahoo financial lookup failed, falling back to Alpha Vantage:", error);
  }

  if (process.env.USE_ALPHA_VANTAGE === "false") {
    const fallbackData = fallbackFinancialProfile(company);
    setCachedValue(cacheKey, fallbackData, 5 * 60 * 1000);
    return fallbackData;
  }

  try {
    const { symbol, companyName: searchedName } = await resolveSymbol(company);

    await wait(1300);

    const overview = await alphaVantageRequest({
      function: "OVERVIEW",
      symbol
    });

    await wait(1300);

    const quote = await alphaVantageRequest({
      function: "GLOBAL_QUOTE",
      symbol
    });

    if (!overview.Symbol) {
      throw new Error(`Financial overview was not available for ${symbol}.`);
    }

    const globalQuote = quote["Global Quote"] || {};
    const financialData = {
      symbol,
      companyName: overview.Name || searchedName,
      currentStockPrice: priceValue(globalQuote["05. price"]),
      marketCap: compactNumber(overview.MarketCapitalization),
      peRatio: overview.PERatio && overview.PERatio !== "None" ? overview.PERatio : null,
      revenue: compactNumber(overview.RevenueTTM),
      profitMargin: percentValue(overview.ProfitMargin),
      revenueGrowth: percentValue(overview.QuarterlyRevenueGrowthYOY),
      sector: overview.Sector || null,
      industry: overview.Industry || null,
      description: overview.Description || null
    };

    setCachedValue(cacheKey, financialData, 15 * 60 * 1000);
    return financialData;
  } catch (error) {
    console.warn("Alpha Vantage financial lookup failed, using limited financial profile:", error);
    const fallbackData = fallbackFinancialProfile(company);
    setCachedValue(cacheKey, fallbackData, 5 * 60 * 1000);
    return fallbackData;
  }
}
