# ScopeXtract

<p align="center">
  <strong>Turn unclear website requests into clear, evidence-backed project briefs.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-Hackathon%20Prototype-6f42c1" alt="Hackathon Prototype">
  <img src="https://img.shields.io/badge/Frontend-Next.js-000000" alt="Next.js">
  <img src="https://img.shields.io/badge/Language-TypeScript-3178C6" alt="TypeScript">
  <img src="https://img.shields.io/badge/Extraction-GLiNER2.5-0A7B83" alt="GLiNER2.5">
  <img src="https://img.shields.io/badge/LLM-Groq%20GPT--OSS-orange" alt="Groq GPT-OSS">
</p>

ScopeXtract helps freelancers and small teams understand what a client has actually requested before work begins. It analyses a pasted project request, separates confirmed requirements from unclear wording and missing decisions, highlights the original evidence, and creates an editable brief with a deliverables checklist and prioritised questions for the client.

> **Core principle:** An AI suggestion must never silently become an agreed project requirement.

## Table of contents

- [The problem](#the-problem)
- [What ScopeXtract does](#what-scopextract-does)
- [Key features](#key-features)
- [How it works](#how-it-works)
- [Model evaluation](#model-evaluation)
- [Project structure](#project-structure)
- [Run ScopeXtract locally](#run-scopextract-locally)
- [Useful commands](#useful-commands)
- [Privacy and responsible use](#privacy-and-responsible-use)
- [Current scope and limitations](#current-scope-and-limitations)
- [Roadmap](#roadmap)
- [Team](#team)
- [AI usage disclosure](#ai-usage-disclosure)

---

## The problem

Freelancers and small teams often receive project requests through chats and emails. These requests may omit important details such as the number of pages, required features, content responsibilities, budget, deadline, hosting, or acceptance criteria.

For example:

> Build a modern website quickly.

This does not define what “modern” means, how many pages are needed, what the website must do, or what “quickly” means. Starting work without clarifying these details can create misunderstandings between the client and the person building the project.

ScopeXtract turns that initial request into a structured draft that makes known information, uncertainty, exclusions, and unanswered questions visible.

## What ScopeXtract does

1. Accepts a project request pasted from a client message or email.
2. Extracts requirements such as pages, features, design preferences, content, platform, integrations, constraints, dates, and responsibilities.
3. Links extracted requirements to phrases in the original request.
4. Labels requirements as **Confirmed**, **Unclear**, or **Missing**.
5. Records whether an item is **Included**, **Excluded**, or **Conditional**, and captures its modality where possible.
6. Highlights vague language and potential conflicts.
7. Identifies relevant decisions that the request has not settled.
8. Generates an editable project brief, deliverables checklist, and prioritised client questions.
9. Lets users copy or export the generated content.
10. Supports project-request analysis in **English, Hindi, and Hinglish (Hindi + English)**.

The first release focuses on website requests. Other project types can be added after the website workflow has been evaluated.

---

## Key features

### Evidence-backed requirements

- Keeps the original request visible during review.
- Highlights source phrases associated with extracted items.
- Stores source quotations and offsets for highlighting.
- Checks whether a quotation exists in the original request.
- Treats exact quote matching and semantic support as different quality checks.

### Requirement status, polarity, and modality

| Attribute | Values | Meaning |
|---|---|---|
| Status | Confirmed, Unclear, Missing | How clearly the request settles the decision |
| Polarity | Included, Excluded, Conditional | Whether the item is in scope, out of scope, or depends on a condition |
| Modality | Must, Should, May, Tentative | How strongly the client expresses the item |

An explicitly excluded feature is not treated as a requested deliverable. A conditional or optional feature is kept separate from the confirmed base scope.

### Vague terms and source coverage

- Detects vague expressions such as “modern”, “simple”, “professional”, “affordable”, and “ASAP”.
- Highlights vague wording in the original request.
- Calculates a source-coverage indicator for the reviewed request.
- Helps users identify where more detail may be needed.

Coverage is an analysis aid, not a guarantee that every requirement has been found.

### Missing decisions and client questions

- Uses website-specific decision prompts to identify unresolved details.
- Produces prioritised follow-up questions labelled P1, P2, and P3.
- Provides checkboxes so users can track questions that have been addressed.
- Keeps unanswered fields marked as **To be confirmed**.

### Editable outputs

- Editable project brief and checklist.
- Copy as Markdown, plain text, email, or chat message.
- Calendar export through `.ics` and Google Calendar links where supported by the current interface.
- Optional quote and project-sketch views where enabled in the application.

### Multilingual input

- Supports English, Hindi, and Hinglish (Hindi mixed with English).
- The internal TypeScript language key `hinglish` is displayed in the interface as **Hindi + English**.
- Multilingual performance should be evaluated separately; support in the interface does not imply equal accuracy for every language or code-mixed request.

### Privacy controls

- PII-masking helper for supported personal-data patterns.
- Device history is opt-in rather than automatically saved.
- Users can clear saved device data.
- API keys are configured on the server and should not be exposed in browser code.

Masking is a safeguard, not a guarantee that all personal or confidential information will be detected. Users should avoid submitting information they are not authorised to share with an external AI provider.

---

## How it works

```mermaid
flowchart TD
    A[Paste client request] --> B[Input validation and privacy masking]
    B --> C[Extraction and analysis]
    C --> D[Hosted LLM: Groq GPT-OSS 120B]
    C --> E[GLiNER2.5 extraction service]
    D --> F[Common requirement representation]
    E --> F
    F --> G[Rules and evidence validation]
    G --> H[Status, polarity, modality and conflict review]
    H --> I[Vague-term and coverage analysis]
    I --> J[Website decision checklist]
    J --> K[Editable brief, checklist and client questions]
```

The LLM and GLiNER paths are evaluated as separate extraction approaches. They are not assumed to be interchangeable, and their outputs should pass through common validation before being used in a brief. The deterministic rules engine provides a lightweight baseline and supports checks that should not be left solely to a language model.

### Main technologies

- **Frontend and application:** Next.js, React, TypeScript
- **Styling:** Tailwind CSS
- **LLM inference:** Groq API with `openai/gpt-oss-120b`
- **Structured extraction baseline:** GLiNER2.5 Small (`fastino/gliner2.5-small-v1`)
- **Older comparison baseline:** GLiNER v2.1 (`urchade/gliner_small-v2.1`)
- **GLiNER2.5 service:** Python and FastAPI
- **Validation:** TypeScript rules and structured schema validation
- **Testing:** Vitest, TypeScript compiler, ESLint
- **Optional shared storage:** Upstash Redis, if enabled in the deployment

---

## Model evaluation

The current benchmark contains **32 independent website-request test cases**. The figures below are from the recorded evaluation runs supplied for this project. They describe performance on this dataset only and should not be interpreted as a guarantee of performance on all real-world requests.

| Metric | Rules | GLiNER v2.1 | GLiNER2.5 Small | Groq GPT-OSS 120B |
|---|---:|---:|---:|---:|
| Cases scored | 32/32 | 32/32 | 32/32 | 32/32 |
| Project-type accuracy | 87.50% | Not classified | Not classified | 96.88% |
| Exclusion precision | N/A* | 1.00 | 0.8235 | 1.00 |
| Exclusion recall | 0.00 | 0.0476 | 0.6667 | 1.00 |
| Maybe precision | N/A* | N/A** | 0.50 | 1.00 |
| Maybe recall | 0.00 | 0.00** | 0.40 | 1.00 |
| Conflict precision | N/A* | Not detected | Not detected | 0.1765 |
| Conflict recall | 0.00 | Not detected | Not detected | 0.4286 |
| Exact source-quote accuracy | 100% | 100% | 100% | 100% |
| Recorded runtime | ~0.35 s | ~2.13 s | ~2.74 s | ~339.2 s |

**Notes:**

- `N/A*` means the rules engine made no positive predictions for that category, so precision is undefined; recall was zero.
- `N/A**` means GLiNER v2.1 made no positive maybe predictions. Its precision is undefined; recall was zero.
- GPT-OSS 120B completed all 32 cases with zero fallback-model results in the latest recorded run.
- GPT-OSS conflict detection produced 3 true positives, 14 false positives, and 4 false negatives. Its conflict precision and recall therefore need improvement before conflicts can be treated as reliable without review.
- GLiNER v2.1 extracted 56 spans; GLiNER2.5 Small extracted 112 spans in the recorded runs.
- GLiNER2.5 exclusion results were 14 true positives and 3 false positives; its maybe results were 4 true positives and 4 false positives.
- **Exact source-quote accuracy is not semantic evidence accuracy.** A quotation can match the source text but still fail to support the extracted claim. Semantic support must be evaluated separately.
- Runtime depends on hardware, API availability, network conditions, concurrency, and model loading. The recorded values are not universal latency guarantees.

### Current interpretation

- **GPT-OSS 120B** is the strongest current result for project-type classification, exclusions, and tentative/optional requirements in this benchmark. Its conflict false-positive rate is a significant weakness.
- **GLiNER2.5 Small** is a useful local extraction baseline and performs better than the older GLiNER v2.1 checkpoint on exclusions and maybes in this test set. Its false positives and missed maybes still need attention.
- **Rules** are fast and predictable, but the current rules-only benchmark misses the tested exclusions, maybes, and conflicts.
- No single model is declared universally best. The project uses the benchmark to understand strengths and limitations and retains validation and human review for uncertain decisions.

### Training data and fine-tuning decision

The repository includes `eval/train-set.json`, containing **120 balanced training requests and 428 verified spans**. This dataset represents completed data preparation and annotation work.

ScopeXtract uses the existing GPT-OSS and GLiNER2.5 models as baselines, with deterministic validation and an evidence-based review workflow. Fine-tuning shall be reconsidered later if additional labelled data, time, and evaluation results justify it. The training set is not used as the independent 32-case test set.

---

## Project structure

The main project areas are:

```text
ScopeXtract/
├── eval/
│   ├── ANNOTATION_GUIDELINES.md
│   ├── dev-set.json
│   ├── train-set.json
│   ├── test-set.json
│   ├── results-rules.json
│   ├── results-gliner-v2.1.json
│   ├── results-gliner.json
│   ├── results-llm.json
│   └── run-*.eval.ts
├── services/
│   └── gliner25/
│       └── app.py
├── src/
│   ├── app/
│   │   └── api/
│   ├── components/
│   └── lib/
│       ├── analyse.ts
│       ├── coverage.ts
│       ├── gliner.ts
│       ├── llm.ts
│       ├── masking.ts
│       ├── stance.ts
│       ├── types.ts
│       ├── verify.ts
│       └── ...
├── .env.example
├── package.json
└── README.md
```

---

## Run ScopeXtract locally

### Prerequisites

- Node.js 20.9 or newer
- npm
- Python for the GLiNER2.5 FastAPI service
- A Groq API key for hosted LLM analysis

### 1. Get the source code

Open the ScopeXtract repository on GitHub and use **Code → HTTPS** to copy its clone URL. Then clone it and change into the downloaded repository directory. The repository URL is not hard-coded here because the public ScopeXtract repository URL was not provided when this README was prepared.

### 2. Install frontend dependencies

From the repository root:

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local`.

macOS/Linux:

```bash
cp .env.example .env.local
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Set the required Groq key and the GLiNER2.5 service URL:

```env
GROQ_API_KEY=your_groq_api_key
GLINER_API_URL=http://127.0.0.1:8001/extract
```

The environment variables used by the application are:

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Yes, for hosted LLM analysis | Authenticates requests to Groq |
| `GLINER_API_URL` | Required for GLiNER2.5 analysis | GLiNER2.5 extraction endpoint; local default URL is `http://127.0.0.1:8001/extract` |
| `GLINER_TIMEOUT_MS` | No | GLiNER request timeout in milliseconds; default is `3000` |
| `OWNER_PASSWORD` | If owner-only actions are enabled | Protects owner-only actions |
| `OWNER_WHATSAPP` | No | Optional owner contact link |
| `OWNER_EMAIL` | No | Optional owner contact link |
| `KV_REST_API_URL` | If shared Upstash storage is enabled | Upstash Redis REST endpoint |
| `KV_REST_API_TOKEN` | If shared Upstash storage is enabled | Upstash Redis REST token |
| `DEMO_PASSWORD` | If demo-owner access is enabled | Optional demo access password |
| `DEMO_ACCOUNT` | If demo-account switching is enabled | Optional demo-account setting |

Never commit `.env.local` or publish API keys. If the contact form uses FormSubmit, verify its configured recipient before making the repository public.

### 4. Start the GLiNER2.5 FastAPI service

The GLiNER2.5 service is separate from the Next.js application. Open a second terminal:

```bash
cd services/gliner25
python -m venv .venv
```

Activate the environment.

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install the service dependencies. If the service contains a `requirements.txt`, use it:

```bash
pip install -r requirements.txt
```

If there is no `requirements.txt`, install the packages required by the GLiNER2.5 service:

```bash
pip install "gliner2[local]" fastapi uvicorn
```

Start the service from the `services/gliner25` directory:

```bash
uvicorn app:app --host 127.0.0.1 --port 8001
```

The local GLiNER2.5 endpoint is:

```text
http://127.0.0.1:8001/extract
```

The first model run may need to download model files. Keep the service running while using GLiNER2.5 from the Next.js application. If model loading or the first inference takes longer than the configured timeout, increase `GLINER_TIMEOUT_MS` in `.env.local`.

### 5. Start the Next.js application

Open another terminal in the repository root:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Useful commands

Run these from the repository root:

```bash
# Start the development server
npm run dev

# Run the automated test suite
npm test

# Run lint checks
npm run lint

# Create a production build
npm run build

# Start the production server after building
npm run start

# Run the evaluation test configuration
npm run eval
```

The repository also contains dedicated evaluation runners for the rules engine, hosted LLM, and GLiNER services. Use the invocation documented in the corresponding runner or evaluation notes. Keep the model ID, dataset version, timestamp, and fallback status in each saved result so comparisons remain reproducible.

---

## Privacy and responsible use

ScopeXtract processes client-provided text and may send masked request content to an external hosted model when the LLM path is used. Before production use:

- Tell users when their request will be processed by an external AI provider.
- Do not save requests on the device unless the user opts in.
- Provide a clear way to delete locally saved data.
- Keep secrets and provider API keys on the server.
- Avoid logging raw client requests unless necessary and disclosed.
- Review the privacy and data-retention terms of the selected model provider.
- Treat model output as untrusted until it passes application validation.
- Ask users to review the generated brief and client questions before sharing them.

PII masking can reduce exposure but cannot guarantee that every personal, confidential, or commercially sensitive detail will be detected. ScopeXtract is a drafting and clarification aid; it does not replace client approval or a signed statement of work.

---

## Current scope and limitations

- The initial product is focused on website project requests.
- The benchmark contains 32 labelled test requests; results are useful for iteration but are not proof of production-level generalisation.
- Conflict detection requires further improvement, particularly because the current GPT-OSS benchmark produced many false-positive conflicts.
- Exact quotation matching does not by itself prove semantic support for a claim.
- The GLiNER2.5 service is a separate Python service and must be deployed and secured separately from the Next.js frontend.
- Fine-tuning is deferred for the hackathon version.
- Generated briefs and questions are drafts and should be reviewed by the user and confirmed with the client.

---


## Team

**Developer:** Putta Sidhartha  

---

## AI usage disclosure

ScopeXtract uses a hosted language model for structured requirement extraction and a GLiNER2.5 service as an alternative extraction baseline. Deterministic rules and application-side validation support the review process. AI-generated requirements, classifications, and questions may be incorrect; users should inspect the source evidence and confirm unresolved decisions with the client before treating the brief as an agreed scope.
