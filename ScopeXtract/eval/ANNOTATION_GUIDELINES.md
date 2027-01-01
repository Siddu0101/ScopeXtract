# Annotation Guidelines: Polarity, Modality & Conflicts

## 1. Polarity
- **positive**: Feature, constraint, or deliverable explicitly requested.
- **negative**: Explicitly ruled out ("no blog", "without login", "skip payments").
- **unspecified**: Implicitly absent or neutral mention with no clear stance.

## 2. Modality
- **required**: Hard requirement ("must", "need", "essential", "mandatory").
- **preferred**: Desired but flexible ("prefer", "ideally", "would like").
- **optional**: Explicitly non-essential ("optional", "nice to have", "bonus").
- **tentative**: Uncertain or deferred ("maybe", "might", "later", "phase 2").
- **conditional**: Dependent on another factor ("if budget allows", "if time permits").
- **unspecified**: No modality cue present.

## 3. Conflicts
- **polarity**: Same category has both `positive` and `negative` mentions.
- **modality**: Same category is marked both `required` and `optional`/`tentative`.
- **value_mismatch**: Incompatible concrete values (e.g., two different budgets or deadlines).
