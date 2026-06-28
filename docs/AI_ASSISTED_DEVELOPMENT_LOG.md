# AI-Assisted Development Log

## Disclosure

This project was built collaboratively with OpenAI Codex. This document is a curated, sanitized record of the user requests and resulting engineering work. It is not represented as a verbatim export of hidden model reasoning or system instructions. API keys and other secrets are intentionally omitted.

## Session Summary

### 1. Initial build

**User request:** Build a production-quality AI Investment Research Agent using Next.js 15, React, Tailwind CSS, Next.js API routes, LangChain.js, Gemini, financial data, and news data.

**Work completed:** Created the JavaScript-only full-stack structure, API orchestration route, financial/news integrations, Gemini sentiment chain, LangChain investment agent, responsive UI, validation, caching, retry logic, and README.

### 2. Provider and model failures

**Observed issues:**

- The configured Gemini model initially returned `404 Not Found`.
- Gemini later returned `429 Too Many Requests` with a free-tier quota of zero.
- Alpha Vantage returned its 25-request daily limit message.

**Engineering response:** Updated the model configuration, added recoverable-error handling, implemented deterministic sentiment and decision fallbacks, and added a Yahoo Finance path for quote data. The UI clearly labels unavailable fundamentals instead of inventing values.

### 3. Reliability and latency

**User request:** Diagnose slow loading and reports that only worked for Tesla.

**Engineering response:** Removed hard-coded behavior, improved symbol resolution for arbitrary public companies, added common symbol mappings for demonstration companies, introduced TTL caching and retries, and cleaned duplicate Next.js processes that were causing memory pressure.

### 4. User experience

**User request:** Make the interface more user-friendly.

**Work completed:** Added quick company choices, staged loading feedback, responsive report hierarchy, decision/confidence emphasis, metric summaries, clearer quota states, linked news sources, and actionable error messages.

### 5. Server response bug

**Observed issue:** The browser displayed `Unexpected token '<', '<!DOCTYPE' is not valid JSON`.

**Root cause:** A running development server had stale/corrupted `.next` output after a production build, returning an HTML 500 page to an API request.

**Engineering response:** Restarted a clean server, cleared generated output, and changed the client to verify response content type before parsing JSON.

### 6. Product differentiation

**User request:** Add unique features so the assignment does not look like a generic AI-generated application.

**Work completed:** Added an auditable evidence scorecard, data-coverage meter, bull-vs-bear memo, source transparency, report timestamp, and an interactive scenario lab that stress-tests valuation and sentiment assumptions without presenting hypothetical outputs as live facts.

## Verification Performed

- Repeated successful `npm run build` checks with Next.js 15.
- Direct POST requests to `/api/analyze` for Apple, Microsoft, Infosys, Tesla, and TCS during development.
- Confirmed valid JSON responses and graceful provider-quota behavior.
- Confirmed the enhanced research brief returns four scorecard dimensions plus bull/bear evidence and coverage.

## How AI Was Used

- Code generation and refactoring
- Debugging API/model/provider failures
- Architecture and fallback design
- UI/UX iteration
- Documentation and submission packaging
- Build and endpoint verification

## Human Decisions Retained

The developer selected the product scope, supplied provider credentials, reviewed the running UI, reported failures, prioritized robustness, and requested differentiation. AI output was iteratively tested and corrected rather than accepted as a one-shot generation.

