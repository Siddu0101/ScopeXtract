import { readFileSync, writeFileSync } from "node:fs";
import { test } from "vitest";
import { extractWithGliner } from "../src/lib/gliner";

interface TestCase {
  id: string;
  request: string;
  expected: {
    projectType: string;
    exclusions: string[];
    maybes: string[];
    conflicts: string[];
  };
}

const cases = JSON.parse(readFileSync("eval/test-set.json", "utf8")) as TestCase[];
const norm = (s: string) => s.toLowerCase().trim();
const hit = (predicted: string[], target: string) => {
  const t = norm(target);
  return predicted.some((p) => {
    const n = norm(p);
    return n.includes(t) || t.includes(n);
  });
};

test(
  "evaluate GLiNER2.5 on test-set.json",
  async () => {
    if (!process.env.GLINER_API_URL) {
      throw new Error("GLINER_API_URL is not set (e.g. set GLINER_API_URL=http://127.0.0.1:8000).");
    }

    let exclTP = 0, exclFP = 0, exclFN = 0;
    let maybeTP = 0, maybeFP = 0, maybeFN = 0;
    let totalSpans = 0, matchedSpans = 0, reachableCases = 0;
    const labelCounts: Record<string, number> = {};
    const perRequest = [];

    for (const c of cases) {
      const spans = await extractWithGliner(c.request);
      if (spans === null) {
        perRequest.push({ id: c.id, reachable: false, spans: [] });
        continue;
      }
      reachableCases++;

      for (const s of spans) {
        totalSpans++;
        labelCounts[s.label] = (labelCounts[s.label] ?? 0) + 1;
        if (norm(c.request).includes(norm(s.text))) matchedSpans++;
      }

      const predExcl = spans.filter((s) => s.label === "exclusion").map((s) => s.text);
      const predMaybe = spans.filter((s) => s.label === "tentative_feature").map((s) => s.text);

      for (const e of c.expected.exclusions) hit(predExcl, e) ? exclTP++ : exclFN++;
      for (const p of predExcl) if (!hit(c.expected.exclusions, p)) exclFP++;

      for (const m of c.expected.maybes) hit(predMaybe, m) ? maybeTP++ : maybeFN++;
      for (const p of predMaybe) if (!hit(c.expected.maybes, p)) maybeFP++;

      perRequest.push({
        id: c.id,
        reachable: true,
        spans,
        exclusionsExpected: c.expected.exclusions,
        exclusionsGot: predExcl,
        maybesExpected: c.expected.maybes,
        maybesGot: predMaybe,
      });
    }

    const pr = (tp: number, fp: number, fn: number) => ({
      precision: tp + fp ? +(tp / (tp + fp)).toFixed(4) : 1,
      recall: tp + fn ? +(tp / (tp + fn)).toFixed(4) : 1,
      tp,
      fp,
      fn,
    });

    const summary = {
      totalCases: cases.length,
      reachableCases,
      totalSpans,
      labelCounts,
      exclusions: pr(exclTP, exclFP, exclFN),
      maybes: pr(maybeTP, maybeFP, maybeFN),
      sourceQuoteAccuracy: totalSpans ? +(matchedSpans / totalSpans).toFixed(4) : 1,
    };

    writeFileSync(
      "eval/results-gliner.json",
      JSON.stringify({ ranAt: new Date().toISOString(), mode: "gliner", summary, perRequest }, null, 2) + "\n"
    );
    console.log("GLiNER Summary:", summary);
    console.log("Saved eval/results-gliner.json");
  },
  120_000
);