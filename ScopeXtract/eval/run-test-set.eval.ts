import { readFileSync, writeFileSync } from "node:fs";
import { test } from "vitest";
import { analyseRequest } from "../src/lib/analyse";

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

function norm(s: string) {
  return s.toLowerCase().trim();
}

function hit(predicted: string[], target: string) {
  const t = norm(target);
  return predicted.some((p) => {
    const n = norm(p);
    return n.includes(t) || t.includes(n);
  });
}

test("evaluate rules on test-set.json", async () => {
  let typeCorrect = 0;
  let exclTP = 0, exclFP = 0, exclFN = 0;
  let maybeTP = 0, maybeFP = 0, maybeFN = 0;
  let conflictTP = 0, conflictFP = 0, conflictFN = 0;
  let totalQuotes = 0, matchedQuotes = 0;

  const perRequest = [];

  for (const c of cases) {
    const result = await analyseRequest(c.request, { apiKey: undefined });
    const typeOk = result.projectType === c.expected.projectType;
    if (typeOk) typeCorrect++;

    const quotes: string[] = [];
    for (const item of result.items) {
      if (item.quote) {
        quotes.push(item.quote);
        totalQuotes++;
        if (norm(c.request).includes(norm(item.quote))) matchedQuotes++;
      }
    }

    const predExcl = result.items
      .filter((i) => i.polarity === "negative")
      .map((i) => i.quote ?? i.statement ?? "");

    const predMaybe = result.items
      .filter((i) => i.modality === "optional" || i.modality === "tentative" || i.modality === "conditional")
      .map((i) => i.quote ?? i.statement ?? "");

    const predConflicts = (result.conflicts ?? []).map((x) => x.category);

    for (const e of c.expected.exclusions) hit(predExcl, e) ? exclTP++ : exclFN++;
    for (const p of predExcl) if (!hit(c.expected.exclusions, p)) exclFP++;

    for (const m of c.expected.maybes) hit(predMaybe, m) ? maybeTP++ : maybeFN++;
    for (const p of predMaybe) if (!hit(c.expected.maybes, p)) maybeFP++;

    for (const cf of c.expected.conflicts) hit(predConflicts, cf) ? conflictTP++ : conflictFN++;
    for (const p of predConflicts) if (!hit(c.expected.conflicts, p)) conflictFP++;

    perRequest.push({
      id: c.id,
      projectTypeExpected: c.expected.projectType,
      projectTypeGot: result.projectType,
      typeOk,
      exclusionsExpected: c.expected.exclusions,
      exclusionsGot: predExcl,
      maybesExpected: c.expected.maybes,
      maybesGot: predMaybe,
      conflictsExpected: c.expected.conflicts,
      conflictsGot: predConflicts,
    });
  }

  const pr = (tp: number, fp: number, fn: number) => ({
    precision: tp + fp ? +(tp / (tp + fp)).toFixed(4) : 1,
    recall: tp + fn ? +(tp / (tp + fn)).toFixed(4) : 1,
    tp, fp, fn,
  });

  const summary = {
    totalCases: cases.length,
    projectTypeAccuracy: +(typeCorrect / cases.length).toFixed(4),
    exclusions: pr(exclTP, exclFP, exclFN),
    maybes: pr(maybeTP, maybeFP, maybeFN),
    conflicts: pr(conflictTP, conflictFP, conflictFN),
    quoteAccuracy: totalQuotes ? +(matchedQuotes / totalQuotes).toFixed(4) : 1,
  };

  writeFileSync(
    "eval/results-rules.json",
    JSON.stringify({ ranAt: new Date().toISOString(), mode: "rules", summary, perRequest }, null, 2) + "\n"
  );
  console.log("Summary:", summary);
  console.log("Saved eval/results-rules.json");
});