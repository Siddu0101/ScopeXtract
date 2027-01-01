import json
import random
from pathlib import Path

random.seed(42)

ROOT = Path(__file__).resolve().parent.parent
TEST_SET_PATH = ROOT / "eval" / "test-set.json"
OUT_PATH = ROOT / "eval" / "train-set.json"

DOMAINS = {
    "website": [
        ("bakery", "custom cakes and daily menu"),
        ("dental clinic", "appointment booking and doctor profiles"),
        ("architecture studio", "project portfolio and inquiry form"),
        ("coaching institute", "course catalog and batch timings"),
        ("travel agency", "tour packages and itinerary inquiry"),
        ("law firm", "practice areas and consultation booking"),
        ("yoga studio", "class schedule and trainer bios"),
        ("catering service", "event menus and quote request"),
    ],
    "store": [
        ("handloom saree store", "UPI checkout and size filters"),
        ("organic spice shop", "cart, coupons, and order tracking"),
        ("sneaker boutique", "product variants and wishlist"),
        ("pet supplies store", "subscription boxes and COD"),
        ("handmade jewelry brand", "lookbook gallery and Razorpay"),
        ("electronics accessories shop", "GST invoicing and bulk pricing"),
    ],
    "app": [
        ("habit tracker", "daily streaks and push reminders"),
        ("tiffin delivery service", "meal calendar and live order status"),
        ("gym membership", "QR check-in and workout logs"),
        ("local electrician booking", "slot booking and technician ratings"),
        ("campus notes sharing", "PDF uploads and subject search"),
        ("expense splitter", "group balances and UPI settle-up"),
    ],
    "design": [
        ("coffee roastery", "logo, packaging labels, and brand guide"),
        ("fintech startup", "UI kit, color palette, and pitch deck"),
        ("skincare brand", "minimal logo and Instagram templates"),
        ("indie podcast", "cover art, typography, and social banners"),
    ],
}

PLATFORMS = {
    "website": ["responsive website", "web portal", "Next.js website", "mobile-friendly site"],
    "store": ["online store", "e-commerce website", "Shopify store", "web storefront"],
    "app": ["Android app", "iOS and Android mobile app", "Flutter app", "mobile app"],
    "design": ["brand identity", "Figma design system", "visual branding", "logo and UI design"],
}

BUDGETS = ["₹25,000", "₹40,000", "₹60,000", "₹1.2 lakh", "$800", "$1,500", "under ₹50k"]
DEADLINES = ["in 3 weeks", "by next month", "within 15 days", "before Diwali", "by Q2", "in 6 weeks"]
VAGUE_TERMS = ["modern", "clean", "ASAP", "affordable", "fast", "scalable", "simple", "user-friendly"]

EXCLUSIONS = [
    "no crypto payments",
    "no blog section",
    "do not include user login",
    "no dark mode needed",
    "skip multi-language support",
    "no third-party ads",
    "no subscription billing",
    "no admin mobile app",
]

MAYBES = [
    "maybe a loyalty points system",
    "possibly WhatsApp notifications later",
    "might add a referral program",
    "optional AI chatbot in phase 2",
    "maybe customer reviews if budget allows",
    "could include analytics dashboard later",
]

CONFLICTS = [
    ("Need it launched in 5 days with full custom backend and 20 integrations, budget ₹15,000.", "budget_vs_scope"),
    ("Must be completely offline-first, and also sync real-time live inventory every second.", "requirement_contradiction"),
    ("Keep it a single-page site only, with separate pages for blog, shop, forum, and careers.", "scope_contradiction"),
    ("No user accounts at all, but users must log in to view their saved order history.", "auth_contradiction"),
]

HINGLISH_TEMPLATES = [
    "Humein ek {platform} chahiye {biz} ke liye with {feat}. Budget around {budget} hai aur delivery {deadline} tak chahiye. {excl} please.",
    "Bhai {biz} ka {platform} banana hai, {vague1} aur {vague2} look chahiye. {feat} zaroori hai, {maybe}.",
    "{biz} ke liye ek {vague1} {platform} chahiye {deadline} tak. {feat} add karna hai, par {excl}. Budget {budget} max.",
    "Ek {platform} banwana hai for {biz} — {feat} hona chahiye, {maybe}. {excl}, aur sab {vague1} hona chahiye.",
]


def find_span(text: str, phrase: str, label: str):
    idx = text.lower().find(phrase.lower())
    if idx == -1:
        return None
    return {
        "start": idx,
        "end": idx + len(phrase),
        "text": text[idx : idx + len(phrase)],
        "label": label,
    }


def build_case(idx: int, ptype: str, slice_name: str):
    biz, feat = random.choice(DOMAINS[ptype])
    platform = random.choice(PLATFORMS[ptype])
    budget = random.choice(BUDGETS)
    deadline = random.choice(DEADLINES)
    v1, v2 = random.sample(VAGUE_TERMS, 2)
    excl = random.choice(EXCLUSIONS)
    maybe = random.choice(MAYBES)

    exclusions, maybes, conflicts, vague_found = [], [], [], []
    lang = "en"

    if slice_name == "clear":
        text = f"We need a {platform} for our {biz} with {feat}. Budget is {budget} and we need it {deadline}."
    elif slice_name == "vague":
        text = f"Looking for a {v1}, {v2} {platform} for a {biz} with {feat}. Need it {v1} and easy to use."
        vague_found = [v1, v2]
    elif slice_name == "exclusions":
        text = f"Build a {platform} for our {biz} with {feat}. Budget {budget}, delivery {deadline}. Strictly {excl}."
        exclusions = [excl]
    elif slice_name == "maybes":
        text = f"We want a {platform} for {biz} featuring {feat}. Budget is {budget}. Also {maybe}."
        maybes = [maybe]
    elif slice_name == "conflicts":
        c_text, c_label = random.choice(CONFLICTS)
        text = f"We need a {platform} for our {biz} with {feat}. {c_text}"
        conflicts = [c_label]
    elif slice_name == "hinglish":
        lang = "hinglish"
        tpl = random.choice(HINGLISH_TEMPLATES)
        text = tpl.format(
            platform=platform,
            biz=biz,
            feat=feat,
            budget=budget,
            deadline=deadline,
            excl=excl,
            maybe=maybe,
            vague1=v1,
            vague2=v2,
        )
        if excl in text:
            exclusions.append(excl)
        if maybe in text:
            maybes.append(maybe)
        for v in (v1, v2):
            if v in text:
                vague_found.append(v)

    spans = []
    candidates = [
        (platform, "platform"),
        (feat, "feature"),
        (budget, "budget"),
        (deadline, "deadline"),
    ]
    for e in exclusions:
        candidates.append((e, "exclusion"))
    for m in maybes:
        candidates.append((m, "tentative_feature"))

    for phrase, label in candidates:
        sp = find_span(text, phrase, label)
        if sp:
            # Verify exact substring match
            assert text[sp["start"] : sp["end"]] == sp["text"]
            spans.append(sp)

    spans.sort(key=lambda s: s["start"])

    return {
        "id": f"train-{slice_name}-{idx:03d}",
        "slice": slice_name,
        "language": lang,
        "request": text,
        "expected": {
            "projectType": ptype,
            "exclusions": exclusions,
            "maybes": maybes,
            "conflicts": conflicts,
            "vagueTerms": sorted(set(vague_found)),
        },
        "spans": spans,
    }


def main():
    test_requests = set()
    if TEST_SET_PATH.exists():
        raw = json.loads(TEST_SET_PATH.read_text(encoding="utf-8"))
        items = raw if isinstance(raw, list) else raw.get("cases", raw.get("requests", []))
        for item in items:
            req = item.get("request") or item.get("text") or ""
            test_requests.add(req.strip().lower())

    slices = ["clear", "vague", "exclusions", "maybes", "conflicts", "hinglish"]
    ptypes = ["website", "store", "app", "design"]

    dataset = []
    seen = set(test_requests)
    idx = 1

    # 20 per slice = 120 labelled training requests
    for s in slices:
        count = 0
        attempts = 0
        while count < 20 and attempts < 200:
            attempts += 1
            ptype = ptypes[count % len(ptypes)]
            case = build_case(idx, ptype, s)
            norm = case["request"].strip().lower()
            if norm in seen:
                continue
            seen.add(norm)
            dataset.append(case)
            idx += 1
            count += 1

    OUT_PATH.write_text(json.dumps(dataset, indent=2, ensure_ascii=False), encoding="utf-8")

    # Print summary
    by_slice = {}
    by_type = {}
    total_spans = 0
    for d in dataset:
        by_slice[d["slice"]] = by_slice.get(d["slice"], 0) + 1
        by_type[d["expected"]["projectType"]] = by_type.get(d["expected"]["projectType"], 0) + 1
        total_spans += len(d["spans"])

    print(f"Saved {len(dataset)} labelled training requests to {OUT_PATH}")
    print(f"Total verified spans: {total_spans}")
    print(f"By slice: {by_slice}")
    print(f"By projectType: {by_type}")


if __name__ == "__main__":
    main()