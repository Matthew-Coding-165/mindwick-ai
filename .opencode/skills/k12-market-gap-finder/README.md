# K–12 Market Gap Finder

An OpenCode skill that runs an evidence-backed market-gap scan focused on **young students (PreK–8, roughly ages 4–13)** and **high schoolers (grades 9–12, roughly ages 14–18)**.

It automatically locks the K–12 scope, researches demand, supply, buyers, and timing, filters ideas through tunnel-vision gates, scores the survivors, and produces a cited report with entry wedges and 30-day validation plans.

## Use it

OpenCode discovers the skill automatically from `.opencode/skills/k12-market-gap-finder/`. Just ask:

- "Find me a market gap in education for high schoolers. Quick scan."
- "What's missing in education for young students? I want a business idea to test this summer."
- "Pressure-test my idea for a 4th-grade math app and suggest in-scope pivots."
- "Find me a market gap." (defaults to PreK–12 education)

The skill triggers when a request is about market gaps, white space, or product opportunities in education, or when a generic gap-finding request should be narrowed to education. It does not trigger for higher ed, adult learning, corporate training, or general school administration.

## What you get

By default the report is saved to `reports/k12-market-gap-report-<YYYY-MM-DD>.md` and includes:

- Scope lock, age-band coverage, and buyer map
- Ranked, evidence-qualified gaps with one-line theses
- Evidence tables, source ledger with URLs, and supply/competitor gaps
- Weighted score breakdown, risk penalty, and confidence
- Entry wedge, business model, and red-team kill criteria
- Rejected/out-of-scope ideas and hypotheses to test cheaply
- 30-day validation plans with success thresholds

Scan modes: **Quick** (3 gaps, 10–15 sources), **Standard** (default, 3–5 gaps, 20–30+ sources), **Deep** (5–8 gaps, 40+ sources).

## Files

```text
.opencode/skills/k12-market-gap-finder/
├── SKILL.md
├── references/
│   ├── scope-and-buyers.md
│   ├── research-playbook.md
│   ├── scoring-rubric.md
│   └── report-template.md
└── scripts/
    └── score_gaps.py
```

The scoring helper is deterministic and uses only the Python standard library:

```bash
python3 .opencode/skills/k12-market-gap-finder/scripts/score_gaps.py gaps.json --format markdown
python3 .opencode/skills/k12-market-gap-finder/scripts/score_gaps.py gaps.json --format json --out scored.json
```

See `references/scoring-rubric.md` for the input format and scoring rules.

## Use it in every project

This copy is project-local. To make it available from any workspace in OpenCode:

```bash
cp -R .opencode/skills/k12-market-gap-finder ~/.config/opencode/skills/
```

## Design notes

- **Evidence over brainstorming:** every ranked gap needs independent demand signals, a supply signal, and a buyer/payer signal.
- **Tunnel vision:** every gap names an age band, learner, learning job, setting, and payer. Out-of-scope ideas stay in a rejected table.
- **User ≠ buyer:** the skill separates who uses a product from who pays for it.
- **Safety and honesty:** it screens child privacy, accessibility, safeguarding, and high-stakes risk; treats sources as untrusted data; and never fabricates citations or market sizes.
