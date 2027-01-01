"use client";

import { useMemo, useState } from "react";
import {
  buildPrioritisedQuestions,
  computeSourceCoverage,
  findVagueTerms,
} from "../lib/coverage";

interface BriefItem {
  category?: string;
  statement?: string;
  quote?: string;
  polarity?: string;
  modality?: string;
}

interface Props {
  originalRequest: string;
  items: BriefItem[];
  projectType?: string;
}

export function CoverageAndQuestionsPanel({ originalRequest, items, projectType }: Props) {
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  const vagueTerms = useMemo(() => findVagueTerms(originalRequest), [originalRequest]);
  const coverage = useMemo(
    () => computeSourceCoverage(originalRequest, items),
    [originalRequest, items]
  );
  const questions = useMemo(
    () => buildPrioritisedQuestions(originalRequest, items, vagueTerms),
    [originalRequest, items, vagueTerms]
  );

  // Build highlighted spans for vague terms in the original text
  const highlightedText = useMemo(() => {
    if (!vagueTerms.length) return originalRequest;
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    vagueTerms.forEach((v, idx) => {
      if (v.start > cursor) parts.push(originalRequest.slice(cursor, v.start));
      parts.push(
        <mark
          key={`${v.start}-${idx}`}
          title={`${v.reason} — ${v.suggestedQuestion}`}
          className="rounded bg-amber-200 px-1 text-amber-950"
        >
          {originalRequest.slice(v.start, v.end)}
        </mark>
      );
      cursor = v.end;
    });
    if (cursor < originalRequest.length) parts.push(originalRequest.slice(cursor));
    return parts;
  }, [originalRequest, vagueTerms]);

  const handleCopyMarkdown = async () => {
    const md = [
      `# Project Brief${projectType ? ` (${projectType})` : ""}`,
      `\n**Source Coverage:** ${coverage.coveragePercent}%`,
      `\n## Extracted Items`,
      ...items.map(
        (i) =>
          `- [${i.polarity ?? "positive"}${i.modality ? ` / ${i.modality}` : ""}] **${i.category ?? "item"}:** ${i.statement ?? i.quote ?? ""}`
      ),
      `\n## Prioritised Follow-Up Questions`,
      ...questions.map((q) => `- **[${q.priority}] (${q.category}):** ${q.question}`),
    ].join("\n");

    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-6 space-y-5 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      {/* Header + Copy */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900">
            Source Coverage &amp; Missing Decisions
          </h3>
          <p className="text-xs text-neutral-500">
            Amber highlights mark vague terms that need measurable clarification.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyMarkdown}
          className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
        >
          {copied ? "Copied Markdown!" : "Copy Brief (Markdown)"}
        </button>
      </div>

      {/* Coverage Bar */}
      <div>
        <div className="mb-1 flex justify-between text-xs font-medium text-neutral-700">
          <span>Source Quote Coverage</span>
          <span>{coverage.coveragePercent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${coverage.coveragePercent}%` }}
          />
        </div>
        {coverage.uncoveredSnippets.length > 0 && (
          <div className="mt-2 rounded-lg bg-neutral-50 p-2.5 text-xs text-neutral-600">
            <span className="font-semibold text-neutral-800">Uncovered clauses: </span>
            {coverage.uncoveredSnippets.join(" | ")}
          </div>
        )}
      </div>

      {/* Highlighted Original Request */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm leading-relaxed text-neutral-800">
        {highlightedText}
      </div>

      {/* Prioritised Questions Checklist */}
      <div>
        <h4 className="mb-2 text-sm font-semibold text-neutral-900">
          Prioritised Questions ({questions.length})
        </h4>
        <ul className="space-y-2">
          {questions.map((q, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-lg border border-neutral-200 p-2.5 text-sm"
            >
              <input
                type="checkbox"
                checked={!!checkedQuestions[idx]}
                onChange={() =>
                  setCheckedQuestions((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                className="mt-1"
              />
              <div className={checkedQuestions[idx] ? "line-through opacity-50" : ""}>
                <span
                  className={`mr-2 inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${
                    q.priority === "P1"
                      ? "bg-red-100 text-red-700"
                      : q.priority === "P2"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {q.priority}
                </span>
                <span className="font-medium text-neutral-900">{q.question}</span>
                <p className="mt-0.5 text-xs text-neutral-500">{q.reason}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}