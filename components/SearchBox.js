"use client";

import { useState } from "react";

export default function SearchBox({ onAnalyze, isLoading, activeCompany }) {
  const [company, setCompany] = useState("");
  const examples = [
    { name: "Apple", hint: "Technology" },
    { name: "Microsoft", hint: "Software" },
    { name: "Tesla", hint: "Automotive" },
    { name: "Infosys", hint: "IT services" },
    { name: "TCS", hint: "IT services" }
  ];

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedCompany = company.trim();

    if (!trimmedCompany || isLoading) {
      return;
    }

    onAnalyze(trimmedCompany);
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-lg p-4 sm:p-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="company" className="block text-sm font-semibold text-slate-100">
              Enter Company Name
            </label>
            {isLoading ? (
              <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                Analyzing {activeCompany}
              </span>
            ) : null}
          </div>
          <input
            id="company"
            type="text"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            placeholder="Search a public company"
            className="min-h-14 w-full rounded-lg border border-slate-600/70 bg-slate-950/70 px-4 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-mint focus:ring-4 focus:ring-mint/10"
            disabled={isLoading}
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !company.trim()}
          className="inline-flex min-h-14 items-center justify-center gap-3 rounded-lg bg-mint px-7 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
        >
          {isLoading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950/30 border-t-slate-950" />
          ) : null}
          {isLoading ? "Working" : "Analyze"}
        </button>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-5">
        {examples.map((example) => (
          <button
            key={example.name}
            type="button"
            onClick={() => {
              setCompany(example.name);
              if (!isLoading) {
                onAnalyze(example.name);
              }
            }}
            disabled={isLoading}
            className="rounded-lg border border-slate-700 bg-slate-950/40 p-3 text-left transition hover:border-mint/60 hover:bg-slate-900/70 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="block text-sm font-semibold text-white">{example.name}</span>
            <span className="mt-1 block text-xs text-slate-500">{example.hint}</span>
          </button>
        ))}
      </div>
    </form>
  );
}
