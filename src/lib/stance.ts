import type { CategoryId, Conflict, Modality, Polarity, ReviewItem } from "./types";

const NEGATIVE_RE =
  /\b(no|not|without|don'?t\s+need|do\s+not\s+need|exclude|skip|drop|avoid|none|never|no\s+need\s+for|nahi|mat)\b/i;

const CONDITIONAL_RE =
  /\b(if\s+budget\s+allows|if\s+possible|depending\s+on|subject\s+to|only\s+if|when\s+we\s+have|if\s+time\s+permits)\b/i;

const TENTATIVE_RE =
  /\b(maybe|might|possibly|perhaps|eventually|later|phase\s*2|v2|down\s+the\s+line|not\s+sure|thinking\s+about|shayad)\b/i;

const OPTIONAL_RE =
  /\b(optional|nice\s+to\s+have|bonus|extra|add-?on|could\s+have|would\s+be\s+nice)\b/i;

const PREFERRED_RE =
  /\b(prefer|preferably|ideally|would\s+like|leaning\s+towards|hope\s+to)\b/i;

const REQUIRED_RE =
  /\b(must|need|required|have\s+to|essential|critical|mandatory|definitely|zaroori)\b/i;

export function detectPolarity(text: string | null | undefined): Polarity {
  if (!text || !text.trim()) return "unspecified";
  return NEGATIVE_RE.test(text) ? "negative" : "positive";
}

export function detectModality(text: string | null | undefined): Modality {
  if (!text || !text.trim()) return "unspecified";
  if (CONDITIONAL_RE.test(text)) return "conditional";
  if (TENTATIVE_RE.test(text)) return "tentative";
  if (OPTIONAL_RE.test(text)) return "optional";
  if (PREFERRED_RE.test(text)) return "preferred";
  if (REQUIRED_RE.test(text)) return "required";
  return "unspecified";
}

export function detectConflicts(items: ReviewItem[]): Conflict[] {
  const byCategory = new Map<CategoryId, ReviewItem[]>();
  for (const item of items) {
    if (item.label === "missing") continue;
    const list = byCategory.get(item.category) ?? [];
    list.push(item);
    byCategory.set(item.category, list);
  }

  const conflicts: Conflict[] = [];
  let idx = 1;

  for (const [category, group] of byCategory.entries()) {
    if (group.length < 2) continue;

    const positives = group.filter((i) => i.polarity === "positive");
    const negatives = group.filter((i) => i.polarity === "negative");

    if (positives.length > 0 && negatives.length > 0) {
      conflicts.push({
        id: `conflict-${idx++}`,
        category,
        type: "polarity",
        itemIds: [...positives.map((i) => i.id), ...negatives.map((i) => i.id)],
        reason: `Conflicting positive and negative statements found for "${category}".`,
        question: `Should "${category}" be included or excluded? There are conflicting mentions in the brief.`,
        resolved: false,
      });
    }

    const required = group.filter((i) => i.modality === "required");
    const soft = group.filter(
      (i) => i.modality === "optional" || i.modality === "tentative"
    );

    if (required.length > 0 && soft.length > 0) {
      conflicts.push({
        id: `conflict-${idx++}`,
        category,
        type: "modality",
        itemIds: [...required.map((i) => i.id), ...soft.map((i) => i.id)],
        reason: `Mixed priority for "${category}": marked both required and optional/tentative.`,
        question: `Is "${category}" a hard requirement for launch, or optional/phase 2?`,
        resolved: false,
      });
    }
  }

  return conflicts;
}

export function isExcluded(item: ReviewItem): boolean {
  return item.polarity === "negative";
}

export function isMaybe(item: ReviewItem): boolean {
  return (
    item.polarity !== "negative" &&
    (item.modality === "optional" ||
      item.modality === "tentative" ||
      item.modality === "conditional")
  );
}
