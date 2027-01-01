export interface VagueTermHit {
  term: string;
  start: number;
  end: number;
  reason: string;
  suggestedQuestion: string;
}

export interface PrioritisedQuestion {
  priority: "P1" | "P2" | "P3";
  category: string;
  question: string;
  reason: string;
}

const VAGUE_PATTERNS: Array<{ re: RegExp; reason: string; question: string }> = [
  {
    re: /\b(asap|soon|quickly|urgent|fast)\b/gi,
    reason: "Unbounded timeline or performance target",
    question: "What is the exact target deadline or response-time SLA?",
  },
  {
    re: /\b(affordable|cheap|reasonable budget|low cost|budget[- ]friendly)\b/gi,
    reason: "Budget range not specified",
    question: "What is your maximum budget or target budget range (e.g., INR/USD)?",
  },
  {
    re: /\b(modern|clean|nice|simple|user[- ]friendly|sleek|minimal)\b/gi,
    reason: "Subjective UI/UX term",
    question: "Can you share 1–2 reference apps or specific UI constraints to match?",
  },
  {
    re: /\b(scalable|secure|robust|production[- ]ready)\b/gi,
    reason: "Non-functional requirement lacks measurable criteria",
    question: "What expected user load, auth method, or compliance needs apply?",
  },
  {
    re: /\b(etc\.?|and more|some features|basic features)\b/gi,
    reason: "Open-ended scope",
    question: "Which exact features are must-haves for v1 vs. deferred to later?",
  },
];

export function findVagueTerms(text: string): VagueTermHit[] {
  const hits: VagueTermHit[] = [];
  for (const { re, reason, question } of VAGUE_PATTERNS) {
    re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(text)) !== null) {
      hits.push({
        term: match[0],
        start: match.index,
        end: match.index + match[0].length,
        reason,
        suggestedQuestion: question,
      });
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

export function computeSourceCoverage(
  text: string,
  items: Array<{ quote?: string }>
): { coveredChars: number; totalChars: number; coveragePercent: number; uncoveredSnippets: string[] } {
  const totalChars = text.trim().length;
  if (!totalChars) {
    return { coveredChars: 0, totalChars: 0, coveragePercent: 100, uncoveredSnippets: [] };
  }

  const covered = new Array<boolean>(text.length).fill(false);
  const lower = text.toLowerCase();

  const markSubstring = (sub: string) => {
    const q = sub.trim().toLowerCase();
    if (q.length < 3) return;
    let idx = lower.indexOf(q);
    while (idx !== -1) {
      for (let i = idx; i < Math.min(idx + q.length, text.length); i++) covered[i] = true;
      idx = lower.indexOf(q, idx + q.length);
    }
  };

  for (const item of items) {
    const raw = item.quote?.trim();
    if (!raw || raw.toLowerCase().startsWith("to be confirmed")) continue;

    // 1. Try exact substring match first
    if (lower.includes(raw.toLowerCase())) {
      markSubstring(raw);
      continue;
    }

    // 2. Fallback: match extracted phrases/words (3+ chars) that appear verbatim in the request
    const tokens = raw.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
    for (const tok of tokens) {
      if (lower.includes(tok)) markSubstring(tok);
    }
  }

  let coveredChars = 0;
  for (let i = 0; i < text.length; i++) {
    if (covered[i] && text[i].trim() !== "") coveredChars++;
  }
  const nonSpaceTotal = text.replace(/\s+/g, "").length || 1;
  const coveragePercent = Math.min(100, Math.round((coveredChars / nonSpaceTotal) * 100));

  const uncoveredSnippets = text
    .split(/(?<=[.!?;\n])/)
    .map((s) => s.trim())
    .filter((s) => {
      if (s.length < 15) return false;
      const start = lower.indexOf(s.toLowerCase());
      if (start === -1) return false;
      const slice = covered.slice(start, start + s.length);
      const hitCount = slice.filter(Boolean).length;
      return hitCount / Math.max(1, s.length) < 0.35;
    })
    .slice(0, 5);

  return { coveredChars, totalChars: nonSpaceTotal, coveragePercent, uncoveredSnippets };
}

export function buildPrioritisedQuestions(
  text: string,
  items: Array<{ category?: string; statement?: string; polarity?: string; modality?: string }>,
  vagueTerms: VagueTermHit[]
): PrioritisedQuestion[] {
  const lower = text.toLowerCase();
  const questions: PrioritisedQuestion[] = [];
  const hasCategory = (kw: string) =>
    items.some((i) => `${i.category ?? ""} ${i.statement ?? ""}`.toLowerCase().includes(kw)) ||
    lower.includes(kw);

  // P1 — Blockers (budget, deadline, platform)
  if (!/(₹|rs\.?|\$|usd|inr|budget|\d+\s?k|\d+\s?lakh)/i.test(text)) {
    questions.push({
      priority: "P1",
      category: "budget",
      question: "What is the approved budget or cost ceiling for this project?",
      reason: "No explicit budget constraint found in the request.",
    });
  }
  if (!/(by |deadline|launch|week|month|day|\d{4}|q[1-4])/i.test(text)) {
    questions.push({
      priority: "P1",
      category: "deadline",
      question: "What is the target delivery date or MVP launch window?",
      reason: "No concrete timeline or deadline found.",
    });
  }
  if (!hasCategory("web") && !hasCategory("mobile") && !hasCategory("android") && !hasCategory("ios") && !hasCategory("desktop")) {
    questions.push({
      priority: "P1",
      category: "platform",
      question: "Which target platform(s) must v1 support (Web, Android, iOS, Desktop)?",
      reason: "Target platform is unspecified.",
    });
  }

  // P2 — Vague terms & tentative/optional items
  for (const v of vagueTerms.slice(0, 3)) {
    if (!questions.some((q) => q.question === v.suggestedQuestion)) {
      questions.push({
        priority: "P2",
        category: "clarity",
        question: v.suggestedQuestion,
        reason: `Vague term "${v.term}": ${v.reason}.`,
      });
    }
  }
  const hasMaybe = items.some((i) => i.modality === "optional" || i.modality === "tentative" || i.modality === "conditional");
  if (hasMaybe) {
    questions.push({
      priority: "P2",
      category: "scope",
      question: "Should the tentative/optional features be included in MVP or pushed to phase 2?",
      reason: "Request contains conditional or optional language.",
    });
  }

  // P3 — Non-functional / operational decisions
  if (!hasCategory("deploy") && !hasCategory("host") && !hasCategory("vercel") && !hasCategory("cloud")) {
    questions.push({
      priority: "P3",
      category: "deployment",
      question: "Where should this be hosted/deployed (e.g., Vercel, Cloud Run, existing server)?",
      reason: "Hosting environment is not specified.",
    });
  }

  return questions;
}