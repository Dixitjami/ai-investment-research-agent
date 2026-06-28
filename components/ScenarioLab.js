"use client";

import { useState } from "react";

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export default function ScenarioLab({ baseConfidence = 50 }) {
  const [sentimentShift, setSentimentShift] = useState(0);
  const [valuationShift, setValuationShift] = useState(0);
  const adjustedConfidence = Math.round(clamp(baseConfidence + sentimentShift * 0.35 + valuationShift * 0.45, 5, 95));
  const adjustedDecision = adjustedConfidence >= 60 ? "INVEST" : "PASS";

  return (
    <section className="mt-5 border-t border-slate-700/70 pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mint">Interactive scenario lab</p>
          <h3 className="mt-1 text-lg font-semibold text-white">Stress-test the recommendation</h3>
        </div>
        <div className={`rounded-lg px-4 py-2 text-right ${adjustedDecision === "INVEST" ? "bg-mint/10" : "bg-coral/10"}`}>
          <p className="text-xs text-slate-400">Hypothetical outcome</p>
          <p className={`font-semibold ${adjustedDecision === "INVEST" ? "text-mint" : "text-red-200"}`}>
            {adjustedDecision} · {adjustedConfidence}%
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <label className="block">
          <span className="flex justify-between gap-3 text-sm font-medium text-slate-200">
            News sentiment change <span className="text-mint">{sentimentShift > 0 ? "+" : ""}{sentimentShift}</span>
          </span>
          <input
            type="range"
            min="-30"
            max="30"
            step="5"
            value={sentimentShift}
            onChange={(event) => setSentimentShift(Number(event.target.value))}
            className="mt-3 w-full accent-emerald-400"
          />
          <span className="mt-2 flex justify-between text-xs text-slate-500"><span>More negative</span><span>More positive</span></span>
        </label>
        <label className="block">
          <span className="flex justify-between gap-3 text-sm font-medium text-slate-200">
            Valuation attractiveness <span className="text-gold">{valuationShift > 0 ? "+" : ""}{valuationShift}</span>
          </span>
          <input
            type="range"
            min="-30"
            max="30"
            step="5"
            value={valuationShift}
            onChange={(event) => setValuationShift(Number(event.target.value))}
            className="mt-3 w-full accent-amber-300"
          />
          <span className="mt-2 flex justify-between text-xs text-slate-500"><span>Less attractive</span><span>More attractive</span></span>
        </label>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">
        Scenario outputs are sensitivity estimates, not new market forecasts or financial advice.
      </p>
    </section>
  );
}
