# AI Investment Research Agent

## Overview

AI Investment Research Agent is a full-stack research workspace for public companies. A user enters a company name and receives a structured `INVEST` or `PASS` recommendation supported by live market data, recent news, sentiment, risk, confidence, and explicit reasoning.

Unlike a one-shot LLM wrapper, the app exposes an evidence scorecard, bull and bear cases, data coverage, linked sources, and an interactive scenario lab for stress-testing the recommendation.

> This project is a research demonstration and does not provide financial advice.

## Tech Stack

- Next.js 15 and React 19
- Next.js Route Handlers on Node.js
- Tailwind CSS
- LangChain.js
- Google Gemini
- Yahoo Finance, Alpha Vantage, and NewsAPI
- JavaScript only

## How to Run It

### Prerequisites

- Node.js 20 or newer
- npm
- API keys for Gemini, NewsAPI, and Alpha Vantage

### Setup

```bash
npm install
```

Create `.env.local` from `.env.example` and add your own keys:

```env
GEMINI_API_KEY=your_gemini_api_key
NEWS_API_KEY=your_newsapi_key
ALPHA_VANTAGE_KEY=your_alpha_vantage_key
GEMINI_MODEL=gemini-2.0-flash
USE_GEMINI=true
USE_ALPHA_VANTAGE=true
```

Start development:

```bash
npm run dev -- -p 3000
```

Open `http://localhost:3000`.

Production verification:

```bash
npm run build
npm start
```

Free API plans can exhaust their quotas. Set `USE_GEMINI=false` to use the deterministic local analyst and `USE_ALPHA_VANTAGE=false` to rely on the Yahoo market-data path.

## How It Works

```text
Company query
    |
    v
POST /api/analyze -> validation and orchestration
    |-- Financial research -> Yahoo Finance, then Alpha Vantage fallback
    |-- News research ------> NewsAPI with retry and cache
    |-- Sentiment ----------> Gemini via LangChain, then local fallback
    |-- Decision agent -----> LangChain + Gemini, then local fallback
    |-- Research brief -----> evidence scores, bull/bear case, coverage
    v
Interactive report + scenario lab
```

The server validates input, resolves the ticker, gathers financial and news evidence, and asks an analyst chain for strict JSON. Recoverable provider failures use transparent local fallbacks. Responses are cached with short TTLs to reduce latency and API usage.

### Main Modules

| Path | Responsibility |
| --- | --- |
| `app/api/analyze/route.js` | Orchestrates the four research stages |
| `lib/fetchFinancialData.js` | Symbol resolution and market fundamentals |
| `lib/fetchNews.js` | Recent company-news retrieval |
| `lib/analyzeSentiment.js` | LangChain/Gemini sentiment analysis |
| `lib/investmentAgent.js` | LangChain/Gemini investment decision |
| `lib/buildResearchBrief.js` | Auditable evidence and coverage scores |
| `lib/fallbackAnalysis.js` | Deterministic quota-safe analysis |
| `components/ScenarioLab.js` | Client-side sensitivity analysis |

## Key Decisions and Trade-offs

- **Next.js route handlers:** one deployable application with no separate Express service. This is simple and Vercel-compatible, but long research calls still depend on serverless execution limits.
- **LangChain.js with strict JSON prompts:** keeps model integration modular. Model output can still be malformed, so normalization and fallback logic are required.
- **Yahoo-first market lookup:** keeps basic quote data available when Alpha Vantage's free quota is exhausted. Some deeper fundamentals remain provider-dependent and are clearly marked unavailable.
- **Transparent deterministic fallback:** the product remains usable when Gemini quota is unavailable. The fallback is explainable but less nuanced than an LLM analysis.
- **In-memory TTL cache:** improves local latency and reduces quota usage with little complexity. It does not persist across serverless cold starts; Redis or Vercel KV would be the production upgrade.
- **Decision transparency over prediction:** the evidence scorecard, coverage meter, and bull/bear memo communicate uncertainty. The scenario lab is sensitivity analysis, not a price forecast.

## Example Runs

The following runs were captured from the local API on June 28, 2026. Market values and news sentiment change over time.

| Company | Symbol | Price | PE | Sentiment | Decision | Confidence | Risk | Coverage |
| --- | --- | ---: | ---: | --- | --- | ---: | --- | ---: |
| Apple | AAPL | $283.78 | 34.36 | Neutral | PASS | 58% | Medium | 50% |
| Microsoft | MSFT | $372.97 | 22.23 | Negative | PASS | 48% | High | 50% |
| Infosys | INFY | $10.78 | 13.49 | Neutral | PASS | 58% | Medium | 50% |

Example response shape:

```json
{
  "financialData": { "symbol": "INFY", "currentStockPrice": "$10.78", "peRatio": "13.49" },
  "sentiment": { "classification": "Neutral", "score": "0" },
  "decision": { "decision": "PASS", "confidence": "58%", "risk": "Medium" },
  "researchBrief": {
    "scorecard": ["Valuation", "Growth", "Profitability", "News"],
    "coverage": { "percentage": 50, "label": "Partial coverage" }
  }
}
```

## What I Would Improve With More Time

- Add SEC filings, earnings transcripts, and citation-level evidence extraction.
- Compare a company against sector peers instead of applying fixed valuation thresholds.
- Add historical price and fundamental charts.
- Persist cache and saved reports with Redis/Postgres.
- Stream per-stage progress from the research workflow.
- Add schema validation with Zod and automated API/component tests.
- Use LangGraph.js for resumable multi-agent research with human approval checkpoints.
- Add authentication, watchlists, and scheduled report refreshes.

## AI-Assisted Development

The project was built collaboratively with OpenAI Codex. A sanitized development log is included in [`docs/AI_ASSISTED_DEVELOPMENT_LOG.md`](docs/AI_ASSISTED_DEVELOPMENT_LOG.md). It records the main prompts, engineering decisions, failures, fixes, and verification steps without exposing API keys or private system messages.

## Deployment

The app is Vercel-compatible. Import the repository into Vercel, add the variables from `.env.example` under Project Settings > Environment Variables, and deploy. Never commit `.env.local` or place real secrets in the ZIP.

