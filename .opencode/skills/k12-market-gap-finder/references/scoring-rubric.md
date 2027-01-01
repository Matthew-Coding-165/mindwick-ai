# Scoring Rubric and Red-Team Checklist

Score only candidates that passed the tunnel-vision gates in `SKILL.md`. Low-confidence candidates may be scored as hypotheses, but they stay out of the main ranking and are reported in a separate hypothesis queue.

## 1. Gap types

Tag each gap with one or more types. The type shapes the entry wedge and validation plan.

| Type | Meaning | Typical evidence |
| --- | --- | --- |
| Underserved segment | A specific group is ignored or poorly served by mainstream options | Segment absent from product design/pricing; community complaints; access data |
| Unmet outcome | An important job-to-be-done has no adequate solution | Workarounds, spending on inferior substitutes, repeated failure stories |
| Experience failure | Solutions exist, but are too slow, boring, confusing, inaccessible, or adult-unfriendly | Reviews citing abandonment, usability, motivation, or accessibility failures |
| Trust / evidence gap | Buyers cannot tell what works or trust the claims | Weak or conflicting evidence, review skepticism, procurement barriers, outcome disputes |
| Access / affordability gap | Price, device, connectivity, language, or geography blocks use | Spending data, connectivity/device data, pricing comparisons, segment exclusion |
| Transition gap | Learners fall through the cracks between grades, schools, programs, or into college/career | Drop-off, credit loss, summer slide, application/completion data |
| Workflow / integration gap | Adults or learners must cobble tools together; data and communication break down | Time-use complaints, workaround threads, staff burden, integration complaints |
| Timing / policy gap | A new mandate, funding shift, assessment change, or technology capability creates fresh demand | Enacted policy, budget change, curriculum/assessment adoption, dated catalyst |
| Feedback gap | Learners or adults get feedback too late, too vague, or not actionable | Teacher workload data, grading turnaround, review complaints, tutoring waits |

## 2. Criteria, weights, and anchors

Rate each criterion from 0–10 in whole or half points. Weighted score = Σ (rating ÷ 10 × weight × 100). Positive weighted score ranges from 0 to 100. Final score = max(0, weighted score − risk penalty).

| Criterion | Key | Weight | What a high score means |
| --- | --- | --- | --- |
| Pain and urgency | `pain_urgency` | 18% | The problem is frequent, consequential, and felt strongly by learner/buyer |
| Demand evidence | `demand_evidence` | 16% | Independent, recent, segment-specific evidence, ideally including costly behavior |
| White space and supply failure | `white_space` | 16% | Existing direct and substitute options structurally fail this segment's job |
| Buyer and budget | `buyer_budget` | 14% | A clear payer has budget, incentive, and willingness to pay |
| Reachability and distribution | `reachability` | 10% | The buyer can be reached at plausible cost through credible channels |
| Feasibility and compliance | `feasibility_compliance` | 10% | A lean MVP is realistic; privacy, safety, accessibility, and sales burden are manageable |
| Defensibility and right to win | `defensibility` | 8% | A durable advantage beyond being first or using an LLM |
| Timing | `timing` | 8% | A specific, durable recent catalyst makes now better than earlier or later |

**High score does not mean "good idea."** It means the evidence and economics support testing it next. A low-risk, small, well-evidenced gap can outrank a huge, speculative one.

### Anchors

Use these as calibration guides, not formulas. Half points are allowed.

#### `pain_urgency` (18%)

- **0–2:** Mild inconvenience; infrequent; optional enrichment; little consequence if ignored.
- **3–5:** Real friction or worry, but tolerable or limited to a subset; alternatives are annoying rather than inadequate.
- **6–8:** Frequent and consequential for the segment; measurable learning, cost, or access harm; buyer is actively trying to solve it.
- **9–10:** Acute, high-stakes, or mandated need; strong felt pain; buyer is highly motivated to act now.

#### `demand_evidence` (16%)

- **0–2:** Speculation, a single anecdote, or vendor marketing only.
- **3–5:** One or two demand signals, mostly Tier 3 or loosely tied to the segment.
- **6–8:** Two or three independent demand signals across source types, recent and segment-specific; some evidence of workarounds or spending.
- **9–10:** Multiple independent, dated signals across demand, behavior, and money; costly workarounds or paid commitments; direct evidence from the segment.

#### `white_space` (16%)

- **0–2:** Crowded with well-loved, affordable, accessible options; a free substitute already does the job well.
- **3–5:** Direct or substitute options exist and satisfy most users; dissatisfaction or segment mismatch exists but is not clearly structural.
- **6–8:** Direct tools miss the segment or substitutes fail on a meaningful dimension; few purpose-built options; failure documented across independent sources.
- **9–10:** No adequate option for a specific reachable segment; direct and substitute alternatives all fail on the core job; workarounds are costly and widespread.

An empty category is not automatically white space. If no one serves a segment, check whether the reason is lack of demand, lack of budget, or a structural barrier.

#### `buyer_budget` (14%)

- **0–2:** No identifiable payer; everyone expects it free; no budget or incentive.
- **3–5:** A payer exists but willingness or ability to pay is weak or indirect; small discretionary spend; long sales cycle with no champion.
- **6–8:** Clear payer with a relevant budget and evidence of comparable spending; decision path is plausible.
- **9–10:** Dedicated budget line, paid commitments/pre-orders/pilots, urgent ROI or mandated spend; fast, clear decision-making.

#### `reachability` (10%)

- **0–2:** No credible channel; gatekeepers block access; acquisition cost would exceed revenue.
- **3–5:** Channels exist but are noisy, expensive, or slow; school procurement or trust barriers are significant.
- **6–8:** Identifiable, affordable channels with plausible CAC; communities, partners, search, retail, or pilot pathways exist.
- **9–10:** Direct access to buyers at low cost, existing distribution, strong referral loops, or a ready partner network.

#### `feasibility_compliance` (10%)

Higher = easier and lower-risk to ship responsibly.

- **0–2:** Requires massive content/ops, integrations, approvals, or clinical/regulatory clearance; not MVP-able by a small team.
- **3–5:** Buildable, but meaningful content, support, privacy, accessibility, or sales burden.
- **6–8:** A lean MVP is realistic in weeks, with known privacy, accessibility, and safety controls.
- **9–10:** Simple, fast MVP using existing content/tooling; minimal compliance lift; easy to test with a concierge or prototype.

#### `defensibility` (8%)

- **0–2:** Trivial wrapper or feature; easily copied; no data, workflow, outcome, or community advantage.
- **3–5:** Some brand, content, or community advantage, but replicable by a determined competitor.
- **6–8:** A developing moat: proprietary outcome data, embedded workflow, trusted community, independent evidence, or integration.
- **9–10:** Compounding moat: strong efficacy evidence, network effects, exclusive distribution or content, deep workflow lock-in, or a trusted brand.

#### `timing` (8%)

- **0–2:** No catalyst, or the window has closed; the idea would have worked equally well years ago.
- **3–5:** Generic tailwind ("AI is growing," "online learning is popular") with no specific reason now.
- **6–8:** Specific recent catalyst: enacted policy, curriculum or assessment change, funding shift, demographic change, platform change, or new capability.
- **9–10:** Urgent, dated catalyst with a deadline or budget cycle; a narrow window creates a real opening.

## 3. Risk penalty (0–20)

Subtract residual risk **after plausible mitigations** — not worst-case fantasy and not pre-mitigation panic. Penalize only risks that remain material to this gap.

| Penalty | Level | Guidance |
| --- | --- | --- |
| 0–2 | Low | Standard controls; no unusual safety, privacy, compliance, or go-to-market risk. |
| 3–5 | Moderate | Child data or consent complexity, content quality burden, seasonality, platform dependency, or moderate CAC — all manageable with known controls. |
| 6–9 | High | One or more major unresolved risks: long procurement and budget cycles, high-stakes decisions, clinical/safeguarding exposure, multi-state compliance, or expensive acquisition. |
| 10–20 | Severe | Unmitigated child-safety, privacy, high-stakes, equity, or regulatory risk; or a go-to-market barrier that makes the model implausible without a major structural change. Flag "de-risk before build"; often kill. |

Always record `risk_notes` explaining the score, including mitigations you assumed. Risks to check:

- Child privacy, consent, and data minimization; use of student data or AI vendors.
- Safety, safeguarding, mental health, and crisis escalation.
- High-stakes decisions: grading, admissions, discipline, placement, proctoring.
- Accessibility and equity: disability, language, income, bandwidth, device.
- Efficacy and claims risk; evidence requirements.
- Business-model risks: CAC, seasonality, procurement, teacher adoption, platform dependency, LLM cost.
- Regulatory and political risk; policy windows closing.

## 4. Confidence level

Confidence is separate from score. Assign one level and cite the evidence counts.

| Level | Minimum evidence bar |
| --- | --- |
| **High** | 6+ independent sources across at least 3 signal families; 4+ demand evidence points; 1+ buyer/payer signal and 2+ supply signals; at least one Tier 1 or strong Tier 2 source; recent (last 12–24 months). Key product pricing/features directly verified. |
| **Medium** | 3–5 independent sources across at least 2 signal families; at least one demand, supply, and buyer/payer signal; at least one credible Tier 1/2 or multiple Tier 3 sources. |
| **Low** | 1–2 sources, mostly Tier 3 or anecdotal; no direct buyer/payer evidence; or the thesis relies on untested assumptions. Label **Hypothesis**. |

Rules:

- A low-confidence candidate is a **Hypothesis**: never promote it to the main ranking, even if its computed score is 75 or higher. Report it in a separate "Hypotheses to test cheaply" section with the missing evidence and cheapest test.
- Count independent sources, not links that repeat the same underlying report.
- If a key claim is unverified, say so and lower confidence.
- High confidence does not mean the product will succeed; it means the evidence base is strong enough to justify a cheap test.

## 5. Verdicts and decision rules

`scripts/score_gaps.py` computes the final score and verdict. The decision rules:

| Final score | Confidence | Verdict |
| --- | --- | --- |
| 75–100 | Medium or High | **Priority — validate now** |
| 60–74.9 | Medium or High | **Promising — validate** |
| 45–59.9 | Any | **Watchlist — gather evidence** |
| Below 45 | Any | **Pass — do not pursue now** |
| 60–100 | Low | **Hypothesis only — cheap test first** |
| Below 60 | Low | Use the score-based verdict, still marked low confidence |

Additional rules:

- Risk penalty of 10 or more adds a **HIGH RISK — de-risk before build** flag to any verdict.
- The script scores every input so you can compare candidates, but the report's main ranking includes only **medium- and high-confidence** gaps. List low-confidence results separately as hypotheses.
- Passing a gate does not guarantee inclusion. If fewer than three evidence-qualified gaps clear the bar, report fewer. Never pad the ranking with weak ideas.
- Report the **best evidence-qualified gap in each age band** (young students and high schoolers). If none clears the bar in a band, say so and explain what evidence is missing.
- If two gaps are within 5 points, treat them as practically tied and explain which has the cheaper kill test.

## 6. Scoring JSON and script

Save scoring inputs as JSON. Use half-points if needed; ratings must be 0–10; risk penalty must be 0–20.

```json
{
  "scope": "US, PreK-12, standard scan, 2026-12-31",
  "gaps": [
    {
      "id": "G1",
      "name": "Short specific gap name",
      "age_band": "High school",
      "confidence": "medium",
      "ratings": {
        "pain_urgency": 8,
        "demand_evidence": 7,
        "white_space": 7.5,
        "buyer_budget": 6,
        "reachability": 6,
        "feasibility_compliance": 6,
        "defensibility": 4,
        "timing": 7
      },
      "risk_penalty": 4,
      "risk_notes": "Why the penalty is 4",
      "notes": "Optional context"
    }
  ]
}
```

Run:

```bash
python3 scripts/score_gaps.py gaps.json --format markdown
python3 scripts/score_gaps.py gaps.json --format json --out scored.json
```

The script prints a ranked table with weighted score, risk penalty, final score, confidence, verdict, and per-criterion weighted points. Include the script output in your working files and use it to populate the report tables. Do not override computed scores by hand; if a rating changes, update the JSON and rerun.

## 7. Bottom-up upside sizing (optional, top 1–2 gaps only)

Use only when defensible inputs exist. Present a range, never a single point estimate.

1. **Serviceable population:** number of learners or payers in the target segment. Start from a credible population statistic, then apply explicit segment filters (grade band, geography, eligibility, school type, language, disability, etc.). Cite each input.
2. **Annual revenue per payer:** comparable price × realistic purchase frequency or seats. Use current verified prices; show low/base/high.
3. **Obtainable share in 3 years:** a small, justified share (for example, 0.1–1% for parent-direct products; lower and slower for district sales). State why.
4. **Range:** low/base/high = population × price × share. Label it "indicative annual revenue range at maturity of the test, not a forecast."

Skip sizing when inputs are guesses. Write "Not sized — insufficient data" instead; that is more credible than a made-up TAM. Do not use top-down "$X billion edtech market" figures as demand evidence or as a scoring input.

## 8. Red-team checklist (top three gaps)

Run this after scoring and before writing. Record answers and any score changes.

1. **Why hasn't an incumbent built this?** Is there a structural reason — no budget, hard content ops, compliance, low willingness to pay, or poor distribution? Can you overcome it?
2. **What is the free substitute?** Would a reasonable family, teacher, or student use it instead? If your product is only marginally better, why switch?
3. **Who signs the cheque, and from which budget?** If the user and buyer are different, what makes the buyer act?
4. **What behavior has to change?** By whom — a 6-year-old, a busy teacher, a school counselor, a parent? Is the incentive strong enough?
5. **Is this a painkiller or a vitamin?** Would the buyer notice if it disappeared tomorrow?
6. **Is the evidence independent and fresh?** Strip out vendor content, repeated press releases, and one viral thread. What remains?
7. **Is the segment reachable?** Can you name three specific channels and approximate costs?
8. **What harm could it do?** Privacy, equity, accessibility, dependency, stigma, high-stakes error. Can it be mitigated without gutting the value?
9. **Is the timing real and durable?** Is there a dated catalyst, or just a trend narrative?
10. **What would kill it in 30 days?** State a measurable kill signal before running validation.

After red-teaming, adjust the relevant ratings, risk penalty, confidence, or rank and note the reason in the report. A red-team that changes nothing usually means it was not done seriously.

## 9. Validation-plan guide

For the top one or two gaps, design a 30-day (or shorter) test that targets the **riskiest assumption**, not the easiest task.

| Element | What to include |
| --- | --- |
| Riskiest assumption | The belief that, if false, kills the gap (for example, "parents will pay $25/month" or "teachers will assign it weekly") |
| Test design | Interviews, concierge pilot, landing-page + deposit, pre-sale, prototype usability test, school letter of intent |
| Sample | Who to recruit, how many, and how (specific communities, partners, or channels) |
| Success threshold | Pre-registered numeric threshold (for example, "3 of 10 parents pay a deposit") before running |
| Kill criterion | What result means stop or pivot |
| Timeline and cost | Days and approximate spend |
| Ethics | Consent, no child data without guardian/school approval, no high-stakes claims, no pressure tactics |

Evidence hierarchy for validation: paid commitment (deposit, pre-order, signed pilot) > repeated usage/behavior > strong qualitative pattern > stated interest/waitlist > compliments. A waitlist alone is weak. Do not ask children to make purchase decisions; test with the actual payer and, separately and with consent, with learners for usability.
