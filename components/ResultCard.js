function formatValue(value, fallback = "Not available") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  return value;
}

function Metric({ label, value, tone = "default" }) {
  const toneClass = tone === "positive" ? "border-mint/30 bg-mint/10" : "border-slate-700/70 bg-slate-950/40";

  return (
    <div className={`rounded-lg border p-4 ${toneClass}`}>
      <div className="text-xs font-medium uppercase tracking-[0.12em] text-slate-400">{label}</div>
      <div className="mt-2 text-lg font-semibold text-white">{formatValue(value)}</div>
    </div>
  );
}

function isQuotaLimited(value) {
  return value === "API quota limited";
}

export default function ResultCard({ result }) {
  const { financialData, sentiment, decision, researchBrief } = result;
  const isInvest = decision?.decision === "INVEST";
  const limitedMetrics = [
    ["Revenue Growth", financialData?.revenueGrowth],
    ["Profit Margin", financialData?.profitMargin],
    ["Revenue", financialData?.revenue]
  ].filter(([, value]) => isQuotaLimited(value));

  return (
    <section className="glass-panel rounded-lg p-5 sm:p-6">
      <div className="grid gap-5 border-b border-slate-700/70 pb-5 lg:grid-cols-[1fr_auto] lg:items-start">
        <div>
          <p className="text-sm font-medium text-slate-400">{formatValue(financialData?.symbol, "Ticker")}</p>
          <h2 className="mt-1 text-3xl font-semibold text-white">{formatValue(financialData?.companyName)}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-slate-700 bg-slate-950/50 px-3 py-1 text-xs font-medium text-slate-300">
              {formatValue(financialData?.sector, "Sector unavailable")}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-950/50 px-3 py-1 text-xs font-medium text-slate-300">
              {formatValue(financialData?.industry, "Industry unavailable")}
            </span>
          </div>
        </div>
        <div
          className={`rounded-lg px-5 py-4 text-center ${
            isInvest ? "bg-mint/15 text-mint" : "bg-coral/15 text-red-200"
          }`}
        >
          <p className="text-xs font-medium uppercase tracking-[0.14em]">Final Decision</p>
          <p className="mt-1 text-3xl font-bold">{formatValue(decision?.decision)}</p>
          <p className="mt-2 text-sm text-slate-300">Confidence {formatValue(decision?.confidence)}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Stock Price" value={financialData?.currentStockPrice} tone="positive" />
        <Metric label="Market Cap" value={financialData?.marketCap} tone="positive" />
        <Metric label="PE Ratio" value={financialData?.peRatio} tone="positive" />
        <Metric label="News Sentiment" value={`${formatValue(sentiment?.classification)} (${formatValue(sentiment?.score)})`} />
        <Metric label="Risk Level" value={decision?.risk} />
        <Metric label="Confidence Score" value={decision?.confidence} />
        {!isQuotaLimited(financialData?.revenueGrowth) ? (
          <Metric label="Revenue Growth" value={financialData?.revenueGrowth} />
        ) : null}
        {!isQuotaLimited(financialData?.profitMargin) ? (
          <Metric label="Profit Margin" value={financialData?.profitMargin} />
        ) : null}
      </div>

      {limitedMetrics.length ? (
        <div className="mt-4 rounded-lg border border-gold/25 bg-gold/10 px-4 py-3 text-sm leading-6 text-amber-100">
          <span className="font-semibold text-gold">Data coverage:</span>{" "}
          {limitedMetrics.map(([label]) => label).join(", ")} require a fresh Alpha Vantage quota. Live price,
          market cap, PE ratio, news, sentiment, and decision are still shown.
        </div>
      ) : null}

      {researchBrief ? (
        <div className="mt-6 border-y border-slate-700/70 py-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mint">Evidence scorecard</p>
              <h3 className="mt-1 text-lg font-semibold text-white">What is driving the call</h3>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-white">{researchBrief.coverage.label}</p>
              <p className="text-xs text-slate-400">
                {researchBrief.coverage.available}/{researchBrief.coverage.total} financial fields verified
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {researchBrief.scorecard.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-slate-200">{item.label}</span>
                  <span className="text-slate-400">{item.status} · {Math.round(item.score)}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-mint" style={{ width: `${item.score}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-500">{item.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {researchBrief ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="border-l-2 border-mint pl-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mint">Bull case</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
              {researchBrief.bullCase.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          <section className="border-l-2 border-coral pl-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-red-200">Bear case</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
              {researchBrief.bearCase.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-lg border border-slate-700/70 bg-slate-950/30 p-4">
          <h3 className="text-base font-semibold text-white">Reasoning</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
            {(decision?.reasoning || []).map((reason) => (
              <li key={reason} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-700/70 bg-slate-950/30 p-4">
          <h3 className="text-base font-semibold text-white">Latest News</h3>
          {(result.news || []).length ? (
            <div className="mt-3 space-y-3">
            {(result.news || []).map((article) => (
              <article key={`${article.headline}-${article.publicationDate}`} className="rounded-lg border border-slate-700/70 bg-slate-950/35 p-4">
                {article.url ? (
                  <a href={article.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-white transition hover:text-mint">
                    {article.headline}
                  </a>
                ) : (
                  <p className="text-sm font-semibold text-white">{article.headline}</p>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  {[article.source, article.publicationDate].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-300">{article.summary}</p>
              </article>
            ))}
            </div>
          ) : (
            <p className="mt-3 rounded-lg border border-slate-700/70 bg-slate-950/35 p-4 text-sm leading-6 text-slate-300">
              No recent articles were returned for this query. Sentiment is treated as neutral.
            </p>
          )}
        </div>
      </div>

      {researchBrief ? <ScenarioLab baseConfidence={researchBrief.baseConfidence} /> : null}

      <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-slate-700/70 pt-4 text-xs text-slate-500">
        <span>Generated {result.generatedAt ? new Date(result.generatedAt).toLocaleString() : "just now"}</span>
        <span>Research aid only · Not financial advice</span>
      </footer>
    </section>
  );
}
import ScenarioLab from "@/components/ScenarioLab";
