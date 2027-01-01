import { categoryRank, decisionFor, decisionsFor, isRequired, missingQuestionFor, PROJECT_MAPS, unclearQuestionFor } from "./decisions";
import { detectConflicts, isExcluded, isMaybe } from "./stance";
import type { CategoryId, Lang, ProjectType, ReviewItem } from "./types";

export const TBC = "To be confirmed";

// ---------------------------------------------------------------------------
// Brief: one field per decision the project type needs (plus any others the
// request mentions), respecting exclusions, maybes, and conflicts
// ---------------------------------------------------------------------------

export type FieldStatus = "confirmed" | "partial" | "tbc";

export interface BriefField {
  category: CategoryId;
  label: string;
  value: string;
  status: FieldStatus;
}

export function composeBrief(items: ReviewItem[], type: ProjectType = "website"): BriefField[] {
  const conflicts = detectConflicts(items);
  return decisionsFor(type, items).map((d) => {
    const mine = items.filter((it) => it.category === d.id);
    const confirmedActive = mine.filter((it) => it.label === "confirmed" && !isExcluded(it) && !isMaybe(it));
    const confirmedMaybe = mine.filter((it) => it.label === "confirmed" && isMaybe(it));
    const excluded = mine.filter((it) => it.label !== "missing" && isExcluded(it));
    const unclear = mine.filter((it) => it.label === "unclear" && !isExcluded(it));
    const myConflicts = conflicts.filter((c) => c.category === d.id);

    const parts: string[] = [];
    if (confirmedActive.length) {
      parts.push(confirmedActive.map((c) => c.statement).join("; "));
    }
    if (confirmedMaybe.length) {
      parts.push(`Optional/Maybe: ${confirmedMaybe.map((m) => m.statement).join("; ")}`);
    }
    if (excluded.length) {
      parts.push(`Excluded: ${excluded.map((e) => e.statement).join("; ")}`);
    }
    if (unclear.length) {
      parts.push(`${TBC} (client said: ${unclear.map((u) => `“${u.quote ?? u.statement}”`).join(", ")})`);
    }
    if (myConflicts.length) {
      parts.push(`Conflict: ${myConflicts.map((c) => c.reason).join(" ")}`);
    }

    const hasCore = confirmedActive.length > 0 || (excluded.length > 0 && !unclear.length && !myConflicts.length);
    const hasOpen = unclear.length > 0 || myConflicts.length > 0 || confirmedMaybe.length > 0;

    if (!parts.length) {
      return { category: d.id, label: d.label, value: TBC, status: "tbc" };
    }
    return {
      category: d.id,
      label: d.label,
      value: parts.join(". "),
      status: hasCore && !hasOpen ? "confirmed" : hasCore ? "partial" : "tbc",
    };
  });
}

// ---------------------------------------------------------------------------
// Checklist: what to deliver, exclude, treat as maybe, and confirm
// ---------------------------------------------------------------------------

export interface ChecklistEntry {
  id: string;
  kind: "deliver" | "maybe" | "exclude" | "confirm";
  text: string;
}

/** Decisions that describe work to deliver (the rest are terms: budget, dates, style, approvals). */
const DELIVER_CATEGORIES: CategoryId[] = [
  "deliverable",
  "size",
  "features",
  "content",
  "platforms",
  "technical",
  "done",
  "after_launch",
  "payments",
  "shipping",
  "returns",
  "accounts",
  "admin",
  "app_store",
  "formats",
  "usage_rights",
];

export function composeChecklist(items: ReviewItem[], type: ProjectType = "website"): ChecklistEntry[] {
  const conflicts = detectConflicts(items);
  const sorted = [...items].sort((a, b) => categoryRank(a.category, type) - categoryRank(b.category, type));

  const deliver = sorted
    .filter((it) => it.label === "confirmed" && DELIVER_CATEGORIES.includes(it.category) && !isExcluded(it) && !isMaybe(it))
    .map((it) => ({ id: `d-${it.id}`, kind: "deliver" as const, text: it.statement }));

  const maybe = sorted
    .filter((it) => it.label !== "missing" && DELIVER_CATEGORIES.includes(it.category) && isMaybe(it))
    .map((it) => ({ id: `m-${it.id}`, kind: "maybe" as const, text: `Optional/Phase 2: ${it.statement}` }));

  const exclude = sorted
    .filter((it) => it.label !== "missing" && isExcluded(it))
    .map((it) => ({ id: `x-${it.id}`, kind: "exclude" as const, text: `Excluded: ${it.statement}` }));

  const conflictEntries = conflicts.map((c) => ({
    id: `cf-${c.id}`,
    kind: "confirm" as const,
    text: `Resolve conflict: ${c.question}`,
  }));

  const open = openCategories(items, type).map((c) => ({
    id: `c-${c}`,
    kind: "confirm" as const,
    text: `Confirm ${decisionFor(c, type).label.toLowerCase()} with the client`,
  }));

  return [...deliver, ...maybe, ...exclude, ...conflictEntries, ...open];
}

/** Required decisions with no Confirmed item, in priority order. */
export function openCategories(items: ReviewItem[], type: ProjectType = "website"): CategoryId[] {
  return PROJECT_MAPS[type].required
    .filter((id) => !items.some((it) => it.category === id && it.label === "confirmed"))
    .sort((a, b) => decisionFor(a, type).tier - decisionFor(b, type).tier || categoryRank(a, type) - categoryRank(b, type));
}

// ---------------------------------------------------------------------------
// Questions: one per open decision (and conflicts first), ranked by impact
// ---------------------------------------------------------------------------

export interface ClientQuestion {
  id: string;
  category: CategoryId;
  text: string;
  /** The same question in English, for the freelancer, when text is in another language. */
  english: string;
  kind: "unclear" | "missing";
  tier: 1 | 2 | 3;
}

export const VISIBLE_QUESTIONS = 7;

export function composeQuestions(items: ReviewItem[], type: ProjectType = "website", lang: Lang = "en"): ClientQuestion[] {
  const conflicts = detectConflicts(items);
  const out: ClientQuestion[] = [];

  for (const c of conflicts) {
    out.push({
      id: `q-conflict-${c.id}`,
      category: c.category,
      text: c.question,
      english: c.question,
      kind: "unclear",
      tier: 1,
    });
  }

  for (const d of decisionsFor(type, items)) {
    const mine = items.filter((it) => it.category === d.id);
    const unclear = mine.filter((it) => it.label === "unclear" && !isExcluded(it));
    const hasConfirmed = mine.some((it) => it.label === "confirmed");
    if (unclear.length) {
      const terms = unclear.map((u) => u.quote ?? u.statement);
      const aiQuestion = unclear.length === 1 && unclear[0].source === "ai" && unclear[0].question ? unclear[0].question : null;
      const english = aiQuestion ?? unclearQuestionFor(d.id, terms, type, "en");
      const text = lang === "en" ? english : unclearQuestionFor(d.id, terms, type, lang);
      out.push({ id: `q-${d.id}`, category: d.id, text, english, kind: "unclear", tier: Math.max(1, d.tier - 1) as 1 | 2 | 3 });
    } else if (!hasConfirmed && isRequired(d.id, type)) {
      out.push({
        id: `q-${d.id}`,
        category: d.id,
        text: missingQuestionFor(d.id, type, lang),
        english: missingQuestionFor(d.id, type, "en"),
        kind: "missing",
        tier: d.tier,
      });
    }
  }
  return out.sort(
    (a, b) =>
      a.tier - b.tier ||
      (a.kind === b.kind ? 0 : a.kind === "unclear" ? -1 : 1) ||
      categoryRank(a.category, type) - categoryRank(b.category, type),
  );
}

// ---------------------------------------------------------------------------
// Copy formats
// ---------------------------------------------------------------------------

export function briefAsText(fields: BriefField[], request: string): string {
  const lines = [
    "PROJECT BRIEF (draft: confirmed details only; review before sending)",
    "",
    ...fields.map((f) => `${f.label}: ${f.value}`),
    "",
    "Original request:",
    `"${request.trim()}"`,
  ];
  return lines.join("\n");
}

export function briefAsMarkdown(fields: BriefField[], request: string): string {
  const quoted = request
    .trim()
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");
  return [
    "# Project brief (draft)",
    "",
    "_Confirmed details only. Anything marked “To be confirmed” still needs the client’s answer._",
    "",
    "| Decision | Detail |",
    "|---|---|",
    ...fields.map((f) => `| ${f.label} | ${f.value.replace(/\|/g, "\\|")} |`),
    "",
    "## Original request",
    "",
    quoted,
  ].join("\n");
}

export function checklistAsText(entries: { text: string; kind: string; done?: boolean }[]): string {
  const deliver = entries.filter((e) => e.kind === "deliver");
  const maybe = entries.filter((e) => e.kind === "maybe");
  const exclude = entries.filter((e) => e.kind === "exclude");
  const confirm = entries.filter((e) => e.kind === "confirm");
  const box = (e: { text: string; done?: boolean }) => `[${e.done ? "x" : " "}] ${e.text}`;
  const sections = [
    "DELIVERABLES CHECKLIST",
    ...(deliver.length ? deliver.map(box) : ["(nothing confirmed yet)"]),
  ];
  if (maybe.length) {
    sections.push("", "OPTIONAL / PHASE 2 (MAYBE)", ...maybe.map(box));
  }
  if (exclude.length) {
    sections.push("", "EXCLUSIONS / OUT OF SCOPE", ...exclude.map(box));
  }
  sections.push(
    "",
    "TO CONFIRM BEFORE STARTING",
    ...(confirm.length ? confirm.map(box) : ["(nothing open)"]),
  );
  return sections.join("\n");
}

const EMAIL: Record<Lang, { hello: string; intro: string; outro: string; chat: string }> = {
  en: {
    hello: "Hi,",
    intro: "Thanks for getting in touch about the project. Before I put together a quote and timeline, could you help me with a few details?",
    outro: "Short answers are perfectly fine. Thanks!",
    chat: "Thanks! A few quick questions before I share a quote:",
  },
  hinglish: {
    hello: "Namaste,",
    intro: "Project ke baare mein message karne ke liye thanks. Quote aur timeline bhejne se pehle, kya aap kuch details bata sakte hain?",
    outro: "Chhote answers bhi bilkul theek hain. Thank you!",
    chat: "Thanks! Quote bhejne se pehle kuch chhote sawaal:",
  },
  hi: {
    hello: "नमस्ते,",
    intro: "प्रोजेक्ट के बारे में संपर्क करने के लिए धन्यवाद। कोटेशन और समय-सीमा भेजने से पहले, क्या आप कुछ जानकारी दे सकते हैं?",
    outro: "छोटे जवाब भी बिल्कुल ठीक हैं। धन्यवाद!",
    chat: "धन्यवाद! कोटेशन भेजने से पहले कुछ छोटे सवाल:",
  },
};

export function questionsAsEmail(questions: string[], lang: Lang = "en"): string {
  const e = EMAIL[lang];
  return [e.hello, "", e.intro, "", ...questions.map((q, i) => `${i + 1}. ${q}`), "", e.outro].join("\n");
}

export function questionsAsChat(questions: string[], lang: Lang = "en"): string {
  return [EMAIL[lang].chat, ...questions.map((q, i) => `${i + 1}. ${q}`)].join("\n");
}