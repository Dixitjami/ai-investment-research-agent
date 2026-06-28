"use client";

import { useState } from "react";
import SearchBox from "@/components/SearchBox";
import ResultCard from "@/components/ResultCard";

function LoadingPanel({ company }) {
  const steps = ["Resolving company", "Fetching market data", "Reading news", "Scoring decision"];

  return (
    <div className="glass-panel rounded-lg p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-mint">Analysis in progress</p>
          <h2 className="mt-1 text-xl font-semibold text-white">{company}</h2>
        </div>
        <div className="h-10 w-10 shrink-0 animate-spin rounded-full border-2 border-mint/20 border-t-mint" />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        {steps.map((step, index) => (
          <div key={step} className="rounded-lg border border-slate-700/70 bg-slate-950/35 p-3">
            <div className="text-xs font-semibold text-slate-500">0{index + 1}</div>
            <div className="mt-1 text-sm font-medium text-slate-200">{step}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeCompany, setActiveCompany] = useState("");

  async function handleAnalyze(company) {
    setIsLoading(true);
    setActiveCompany(company);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ company })
      });

      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await response.json()
        : null;

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "The analysis server returned an invalid response. Restart the development server and try again."
        );
      }

      if (!data) {
        throw new Error("The analysis server returned an invalid response. Please try again.");
      }

      setResult(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="subtle-grid min-h-screen px-4 py-6 sm:px-8 lg:px-12">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="grid gap-6 pt-4 lg:grid-cols-[1fr_320px] lg:items-end">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex rounded-full border border-mint/25 bg-mint/10 px-4 py-2 text-sm font-medium text-mint">
              AI market research workspace
            </div>
            <h1 className="text-4xl font-semibold tracking-normal text-white sm:text-5xl lg:text-6xl">
              AI Investment Research Agent
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              Compare financial signals, recent news, sentiment, and risk in one focused company report.
            </p>
          </div>

          <div className="glass-panel rounded-lg p-4">
            <p className="text-sm font-medium text-slate-300">Current mode</p>
            <div className="mt-3 space-y-2 text-sm text-slate-400">
              <div className="flex items-center justify-between gap-3">
                <span>Market data</span>
                <span className="rounded-full bg-mint/10 px-3 py-1 text-xs font-semibold text-mint">Live</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>LLM quota</span>
                <span className="rounded-full bg-gold/10 px-3 py-1 text-xs font-semibold text-gold">Fallback</span>
              </div>
            </div>
          </div>
        </header>

        <SearchBox onAnalyze={handleAnalyze} isLoading={isLoading} activeCompany={activeCompany} />

        {error ? (
          <div className="glass-panel rounded-lg border-coral/40 p-5">
            <p className="text-sm font-semibold text-red-100">Analysis could not finish</p>
            <p className="mt-2 text-sm leading-6 text-red-100/85">{error}</p>
          </div>
        ) : null}

        {isLoading ? <LoadingPanel company={activeCompany} /> : null}

        {result ? <ResultCard result={result} /> : null}
      </section>
    </main>
  );
}
