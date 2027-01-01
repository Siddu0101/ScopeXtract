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
const norm = (s: string) => s.toLowerCase().trim();
const hit = (predicted: string[], target: string) => {
  const t = norm(target);
  return predicted.some((p) => {
    const n = norm(p);
    return n.includes(t) || t.includes(n);
  });
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test(
  "evaluate LLM on test-set.json",
  async () => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("GROQ_API_KEY is not set in environment.");

    const primaryModel = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
    let typeCorrect = 0;
    let exclTP = 0, exclFP = 0, exclFN = 0;
    let maybeTP = 0, maybeFP = 0, maybeFN = 0;
    let conflictTP = 0, conflictFP = 0, conflictFN = 0;
    let totalQuotes = 0, matchedQuotes = 0;
    let primaryCount = 0;
    let fallbackCount = 0;

    const perRequest = [];

    for (let idx = 0; idx < cases.length; idx++) {
      const c = cases[idx];
      let result = await analyseRequest(c.request, { apiKey });
      let usedModel = result.model ?? "none";
      let isPrimary = usedModel === primaryModel;

      // Retry up to 2 times with backoff if rate-limited into a fallback
      for (let attempt = 1; !isPrimary && attempt <= 2; attempt++) {
        console.log(`[${idx + 1}/${cases.length}] ${c.id} fell back (${usedModel}); retrying in 10s (attempt ${attempt}/2)...`);
        await sleep(10_000);
        result = await analyseRequest(c.request, { apiKey });
        usedModel = result.model ?? "none";
        isPrimary = usedModel === primaryModel;
      }

      if (isPrimary) primaryCount++;
      else fallbackCount++;

      console.log(`[${idx + 1}/${cases.length}] ${c.id}: ${usedModel} (${isPrimary ? "primary" : "fallback"})`);

      const predExcl = result.items
        .filter((i) => i.polarity === "negative")
        .map((i) => i.quote ?? i.statement ?? "");

      const predMaybe = result.items
        .filter((i) => i.modality === "optional" || i.modality === "tentative" || i.modality === "conditional")
        .map((i) => i.quote ?? i.statement ?? "");

      const predConflicts = (result.conflicts ?? []).map((x) => x.category);

      // Only score primary model results in the headline summary so fallbacks never mix in.
      if (isPrimary) {
        if (result.projectType === c.expected.projectType) typeCorrect++;
        for (const item of result.items) {
          if (item.quote) {
            totalQuotes++;
            if (norm(c.request).includes(norm(item.quote))) matchedQuotes++;
          }
        }
        for (const e of c.expected.exclusions) hit(predExcl, e) ? exclTP++ : exclFN++;
        for (const p of predExcl) if (!hit(c.expected.exclusions, p)) exclFP++;

        for (const m of c.expected.maybes) hit(predMaybe, m) ? maybeTP++ : maybeFN++;
        for (const p of predMaybe) if (!hit(c.expected.maybes, p)) maybeFP++;

        for (const cf of c.expected.conflicts) hit(predConflicts, cf) ? conflictTP++ : conflictFN++;
        for (const p of predConflicts) if (!hit(c.expected.conflicts, p)) conflictFP++;
      }

      perRequest.push({
        id: c.id,
        modelUsed: usedModel,
        isPrimary,
        mode: result.mode,
        notice: result.notice,
        projectTypeExpected: c.expected.projectType,
        projectTypeGot: result.projectType,
        exclusionsExpected: c.expected.exclusions,
        exclusionsGot: predExcl,
        maybesExpected: c.expected.maybes,
        maybesGot: predMaybe,
        conflictsExpected: c.expected.conflicts,
        conflictsGot: predConflicts,
      });

      // Pause to avoid Groq rate limits
      await sleep(5_000);
    }

    const pr = (tp: number, fp: number, fn: number) => ({
      precision: tp + fp ? +(tp / (tp + fp)).toFixed(4) : 1,
      recall: tp + fn ? +(tp / (tp + fn)).toFixed(4) : 1,
      tp,
      fp,
      fn,
    });

    const summary = {
      primaryModel,
      totalCases: cases.length,
      primaryCount,
      fallbackCount,
      projectTypeAccuracy: primaryCount ? +(typeCorrect / primaryCount).toFixed(4) : 0,
      exclusions: pr(exclTP, exclFP, exclFN),
      maybes: pr(maybeTP, maybeFP, maybeFN),
      conflicts: pr(conflictTP, conflictFP, conflictFN),
      quoteAccuracy: totalQuotes ? +(matchedQuotes / totalQuotes).toFixed(4) : 1,
    };

    writeFileSync(
      "eval/results-llm.json",
      JSON.stringify({ ranAt: new Date().toISOString(), mode: "ai", summary, perRequest }, null, 2) + "\n"
    );
    console.log("LLM Summary:", summary);
    console.log("Saved eval/results-llm.json");
  },
  360_000
);